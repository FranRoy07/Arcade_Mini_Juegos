/* Mini Golf / 9 Hoyos + Práctica */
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

  // Configuración de superficies
  var SURFACES = {
    fairway: { friction: 0.985, color: "#2d6a2d", rough: false },
    rough:   { friction: 0.94,  color: "#1a4d1a", rough: true },
    sand:    { friction: 0.85,  color: "#d4b88c", rough: true },
    water:   { friction: 0.99, color: "#1e88e5", water: true },
    green:   { friction: 0.97, color: "#1a7a1a", rough: false }
  };

  // 9 Hoyos predefinidos
  var HOLES = [
    // Hoyo 1: Recto simple, par 3
    {
      par: 3,
      tee: { x: 0.1, y: 0.5 },
      cup: { x: 0.9, y: 0.5 },
      obstacles: [
        { type: "rough", x: 0.45, y: 0.5, w: 0.15, h: 0.6 }
      ]
    },
    // Hoyo 2: Dogleg derecha, par 4
    {
      par: 4,
      tee: { x: 0.1, y: 0.8 },
      cup: { x: 0.9, y: 0.2 },
      obstacles: [
        { type: "rough", x: 0.5, y: 0.6, w: 0.4, h: 0.4 },
        { type: "sand", x: 0.7, y: 0.25, w: 0.15, h: 0.15 }
      ]
    },
    // Hoyo 3: Con agua central, par 3
    {
      par: 3,
      tee: { x: 0.1, y: 0.5 },
      cup: { x: 0.9, y: 0.5 },
      obstacles: [
        { type: "water", x: 0.45, y: 0.3, w: 0.15, h: 0.4 }
      ]
    },
    // Hoyo 4: En forma de S, par 4
    {
      par: 4,
      tee: { x: 0.1, y: 0.2 },
      cup: { x: 0.9, y: 0.8 },
      obstacles: [
        { type: "rough", x: 0.3, y: 0.0, w: 0.15, h: 0.5 },
        { type: "rough", x: 0.55, y: 0.5, w: 0.15, h: 0.5 },
        { type: "sand", x: 0.8, y: 0.7, w: 0.15, h: 0.2 }
      ]
    },
    // Hoyo 5: Isla verde, par 3
    {
      par: 3,
      tee: { x: 0.1, y: 0.5 },
      cup: { x: 0.85, y: 0.5 },
      obstacles: [
        { type: "water", x: 0.25, y: 0.15, w: 0.55, h: 0.7 }
      ]
    },
    // Hoyo 6: Túnel de arena, par 4
    {
      par: 4,
      tee: { x: 0.5, y: 0.1 },
      cup: { x: 0.5, y: 0.9 },
      obstacles: [
        { type: "sand", x: 0.35, y: 0.3, w: 0.3, h: 0.4 },
        { type: "rough", x: 0.0, y: 0.4, w: 0.35, h: 0.2 },
        { type: "rough", x: 0.65, y: 0.4, w: 0.35, h: 0.2 }
      ]
    },
    // Hoyo 7: Cuadrado con obstáculos, par 5
    {
      par: 5,
      tee: { x: 0.1, y: 0.1 },
      cup: { x: 0.9, y: 0.9 },
      obstacles: [
        { type: "rough", x: 0.4, y: 0.0, w: 0.1, h: 0.6 },
        { type: "water", x: 0.6, y: 0.4, w: 0.1, h: 0.4 },
        { type: "sand", x: 0.8, y: 0.75, w: 0.15, h: 0.2 },
        { type: "rough", x: 0.0, y: 0.6, w: 0.4, h: 0.1 }
      ]
    },
    // Hoyo 8: Zigzag, par 4
    {
      par: 4,
      tee: { x: 0.1, y: 0.7 },
      cup: { x: 0.9, y: 0.3 },
      obstacles: [
        { type: "rough", x: 0.3, y: 0.6, w: 0.15, h: 0.4 },
        { type: "sand", x: 0.55, y: 0.4, w: 0.15, h: 0.2 },
        { type: "rough", x: 0.75, y: 0.1, w: 0.2, h: 0.4 }
      ]
    },
    // Hoyo 9: Final challenge, par 5
    {
      par: 5,
      tee: { x: 0.1, y: 0.5 },
      cup: { x: 0.9, y: 0.5 },
      obstacles: [
        { type: "water", x: 0.3, y: 0.2, w: 0.1, h: 0.6 },
        { type: "sand", x: 0.5, y: 0.4, w: 0.15, h: 0.2 },
        { type: "water", x: 0.7, y: 0.2, w: 0.1, h: 0.6 },
        { type: "sand", x: 0.85, y: 0.4, w: 0.1, h: 0.2 }
      ]
    }
  ];

  var MODES = {
    course:   { name: "9 Hoyos", holes: HOLES.length },
    practice: { name: "Práctica", holes: 1 }
  };

  var els = {};
  var mode = "course";
  var currentHole = 0;
  var strokes = 0;
  var totalStrokes = 0;
  var best = 0;
  var holeComplete = false;
  var ballInHole = false;
  var sinkStart = 0; // timestamp when ball entered the cup
  var waterPenalty = false;
  var paused = false;

  // Ball physics
  var ball = {
    x: 0, y: 0,
    vx: 0, vy: 0,
    r: 0,
    stopped: true
  };

  // Aim state
  var aiming = false;
  var aimStart = { x: 0, y: 0 };
  var aimCurrent = { x: 0, y: 0 };
  var aimRaw = { x: 0, y: 0 }; // unclamped position for power calc
  var maxPower = 28; // velocity units

  var cfg = {};

  function getBestKey() {
    return "golf_best_" + mode;
  }

  function cache() {
    els.canvas = document.getElementById("gf-canvas");
    els.ctx = els.canvas.getContext("2d");
    els.holeEl = document.getElementById("gf-hole");
    els.parEl = document.getElementById("gf-par");
    els.strokesEl = document.getElementById("gf-strokes");
    els.totalEl = document.getElementById("gf-total");
    els.muteBtn = document.getElementById("gf-mute");
    els.overlayStart = document.getElementById("gf-overlay-start");
    els.overlayHole = document.getElementById("gf-overlay-hole");
    els.overlayOver = document.getElementById("gf-overlay-over");
    els.btnPlay = document.getElementById("gf-btn-play");
    els.btnRetry = document.getElementById("gf-btn-retry");
    els.btnModes = document.getElementById("gf-btn-modes");
    els.btnResult = document.getElementById("gf-btn-result");
    els.btnPause = document.getElementById("gf-btn-pause");
    els.overlayPause = document.getElementById("gf-overlay-pause");
    els.btnResume = document.getElementById("gf-btn-resume");
    els.btnPauseNew = document.getElementById("gf-btn-pause-new");
    els.overKicker = document.getElementById("gf-over-kicker");
    els.overTitle = document.getElementById("gf-over-title");
    els.overScore = document.getElementById("gf-over-score");
    els.overBest = document.getElementById("gf-over-best");
    els.holeKicker = document.getElementById("gf-hole-kicker");
    els.holeTitle = document.getElementById("gf-hole-title");
    els.holeDesc = document.getElementById("gf-hole-desc");
    els.btnHoleStart = document.getElementById("gf-btn-hole-start");
    els.btnHoleSkip = document.getElementById("gf-btn-hole-skip");
    els.aimEl = document.getElementById("gf-aim");
    els.aimPowerFill = document.querySelector(".gf-aim__power-fill");
    els.btnPause = document.getElementById("gf-btn-pause");
    els.overlayPause = document.getElementById("gf-overlay-pause");
    els.btnResume = document.getElementById("gf-btn-resume");
    els.btnPauseNew = document.getElementById("gf-btn-pause-new");

    loadBestForCurrentMode();
    buildHolePicker();
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);
  }

  function loadBestForCurrentMode() {
    best = A.storage ? A.storage.getNum(getBestKey(), 0) : 0;
  }

  function buildHolePicker() {
    var grid = document.getElementById("gf-hole-grid");
    grid.innerHTML = "";
    var holes = mode === "course" ? HOLES : [HOLES[currentHole]];
    var startIdx = mode === "course" ? 0 : currentHole;
    for (var i = 0; i < holes.length; i++) {
      var h = holes[i];
      var idx = startIdx + i;
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "gf-hole__btn";
      btn.setAttribute("data-hole", idx);
      btn.innerHTML = (idx + 1) + '<span class="gf-hole__par">Par ' + h.par + '</span>';
      btn.classList.toggle("is-active", idx === currentHole);
      btn.classList.toggle("is-complete", mode === "course" && idx < currentHole);
      btn.addEventListener("click", function () {
        var hIdx = parseInt(this.getAttribute("data-hole"), 10);
        if (mode === "course" && hIdx > currentHole) return; // no saltar adelante en curso
        selectHole(hIdx);
      });
      grid.appendChild(btn);
    }
  }

  function resizeCanvas() {
    var wrap = document.getElementById("gf-canvas-wrap");
    var rect = wrap.getBoundingClientRect();
    var dpr = window.devicePixelRatio || 1;
    var oldW = els.canvas.width / dpr;
    var oldH = els.canvas.height / dpr;
    var relX = oldW > 0 ? ball.x / oldW : 0;
    var relY = oldH > 0 ? ball.y / oldH : 0;
    els.canvas.width = Math.floor(rect.width * dpr);
    els.canvas.height = Math.floor(rect.height * dpr);
    els.canvas.style.width = rect.width + "px";
    els.canvas.style.height = rect.height + "px";
    els.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ball.r = Math.max(8, Math.min(rect.width, rect.height) * 0.018);
    if (oldW > 0 && oldH > 0) {
      ball.x = relX * rect.width;
      ball.y = relY * rect.height;
    }
    draw();
  }

  function syncModeBtns() {
    var btns = document.querySelectorAll(".gf-mode__btn");
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.toggle("is-active", btns[i].getAttribute("data-mode") === mode);
    }
    document.getElementById("gf-help-course").classList.toggle("gf-hidden", mode !== "course");
    document.getElementById("gf-help-practice").classList.toggle("gf-hidden", mode !== "practice");
    var picker = document.getElementById("gf-hole-picker");
    picker.style.display = mode === "course" ? "flex" : "none";
    buildHolePicker();
  }

  function setMode(m) {
    if (m === mode) return;
    mode = m;
    currentHole = 0;
    totalStrokes = 0;
    syncModeBtns();
    loadBestForCurrentMode();
    updateStartRecord();
    initHole();
    draw();
  }

  function selectHole(idx) {
    currentHole = idx;
    strokes = 0;
    buildHolePicker();
    initHole();
    draw();
  }

  function updateStartRecord() {
    var label = mode === "course"
      ? "Mejor total: " + (best || "—")
      : "Hoyo " + (currentHole + 1) + " · Mejor: " + (best || "—");
    document.getElementById("gf-start-record").textContent = label;
  }

  function initHole() {
    var h = HOLES[currentHole];
    var cw = els.canvas.width / (window.devicePixelRatio || 1);
    var ch = els.canvas.height / (window.devicePixelRatio || 1);
    ball.x = h.tee.x * cw;
    ball.y = h.tee.y * ch;
    ball.vx = 0;
    ball.vy = 0;
    ball.stopped = true;
    holeComplete = false;
    ballInHole = false;
    sinkStart = 0;
    waterPenalty = false;
    strokes = 0;
    updateHUD();
  }

  function updateHUD() {
    els.holeEl.textContent = currentHole + 1;
    els.parEl.textContent = HOLES[currentHole].par;
    els.strokesEl.textContent = strokes;
    els.totalEl.textContent = mode === "course" ? totalStrokes : strokes;
  }

  function startHole() {
    initHole();
    els.overlayHole.classList.add("gf-overlay--hidden");
  }

  // ---------------------------- Pause ----------------------------
  function pause() {
    if (holeComplete || paused) return;
    paused = true;
    els.btnPause.textContent = "▶ Seguir";
    els.overlayPause.classList.remove("gf-overlay--hidden");
  }

  function resume() {
    if (holeComplete || !paused) return;
    paused = false;
    els.btnPause.textContent = "⏸ Pausa";
    els.overlayPause.classList.add("gf-overlay--hidden");
  }

  function skipHole() {
    if (mode !== "practice") {
      // En curso, saltar suma par + 2 de penalty
      strokes = HOLES[currentHole].par + 2;
      holeComplete = true;
      nextHole();
      return;
    }
    initHole();
    els.overlayHole.classList.add("gf-overlay--hidden");
  }

  function nextHole() {
    if (mode === "course") {
      totalStrokes += strokes;
      currentHole++;
      if (currentHole >= HOLES.length) {
        gameOver();
        return;
      }
      strokes = 0;
      buildHolePicker();
      updateHUD();
      showHoleIntro();
    } else {
      // Práctica: reiniciar mismo hoyo
      initHole();
    }
  }

  function showHoleIntro() {
    var h = HOLES[currentHole];
    els.holeKicker.textContent = "Hoyo " + (currentHole + 1);
    els.holeTitle.textContent = "Par " + h.par;
    els.holeDesc.textContent = getHoleDescription(h);
    els.overlayHole.classList.remove("gf-overlay--hidden");
  }

  function getHoleDescription(h) {
    var obs = [];
    for (var i = 0; i < h.obstacles.length; i++) {
      var o = h.obstacles[i];
      if (o.type === "water") obs.push("agua");
      else if (o.type === "sand") obs.push("arena");
      else if (o.type === "rough") obs.push("rough");
    }
    var uniq = [...new Set(obs)];
    if (uniq.length === 0) return "Hoyo recto, fairway abierto.";
    return "Obstáculos: " + uniq.join(", ") + ".";
  }

  function gameOver() {
    var totalPar = 0;
    for (var i = 0; i < HOLES.length; i++) totalPar += HOLES[i].par;
    var diff = totalStrokes - totalPar;
    var diffText = diff > 0 ? ("+" + diff + " sobre par") : (diff < 0 ? (diff + " bajo par") : "Par del campo");

    var isWin = totalStrokes < best || best === 0;
    els.overKicker.textContent = isWin ? "¡Nuevo récord!" : "Ronda completada";
    els.overKicker.className = "gf-overlay__kicker " + (isWin ? "is-win" : "");
    els.overTitle.textContent = mode === "course" ? "¡Completaste los 9 hoyos!" : "Hoyo terminado";
    els.overScore.textContent = "Total: " + totalStrokes + " golpes (Par " + totalPar + ") — " + diffText;

    if (isWin) {
      best = totalStrokes;
      if (A.storage) A.storage.set(getBestKey(), best);
      els.overBest.textContent = "¡Nuevo récord: " + best + "!";
    } else {
      els.overBest.textContent = "Récord " + mode + ": " + (best || "—");
    }

    els.btnRetry.textContent = mode === "course" ? "Nueva ronda" : "Reintentar hoyo";

    setTimeout(function () {
      els.overlayOver.classList.remove("gf-overlay--hidden");
    }, 1000);
  }

  // --- Input handling ---
  function getCanvasPos(e) {
    var rect = els.canvas.getBoundingClientRect();
    var clientX = e.clientX || (e.touches && e.touches[0].clientX);
    var clientY = e.clientY || (e.touches && e.touches[0].clientY);
    return {
      x: clientX - rect.left,
      y: clientY - rect.top
    };
  }

  function clampToCanvas(pos) {
    var cw = els.canvas.width / (window.devicePixelRatio || 1);
    var ch = els.canvas.height / (window.devicePixelRatio || 1);
    return {
      x: Math.max(0, Math.min(cw, pos.x)),
      y: Math.max(0, Math.min(ch, pos.y))
    };
  }

  function onPointerDown(e) {
    if (e.target === els.muteBtn) return;
    if (paused || !ball.stopped || holeComplete) return;
    var pos = getCanvasPos(e);
    // Check if clicking near ball
    var dx = pos.x - ball.x;
    var dy = pos.y - ball.y;
    var dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < ball.r * 3) {
      aiming = true;
      aimStart = { x: pos.x, y: pos.y };
      aimCurrent = { x: pos.x, y: pos.y };
      aimRaw = { x: pos.x, y: pos.y };
      // Capture pointer for dragging outside canvas
      if (els.canvas.setPointerCapture) {
        try { els.canvas.setPointerCapture(e.pointerId); } catch (_) {}
      }
      e.preventDefault();
    }
  }

  function onPointerMove(e) {
    if (!aiming || paused) return;
    var pos = getCanvasPos(e);
    // Track raw position for power calculation
    aimRaw = { x: pos.x, y: pos.y };
    // Clamp visual position to canvas
    aimCurrent = clampToCanvas(pos);
    e.preventDefault();
  }

  function onPointerUp(e) {
    if (!aiming || paused) return;
    aiming = false;
    // Release pointer capture
    if (els.canvas.releasePointerCapture) {
      try { els.canvas.releasePointerCapture(e.pointerId); } catch (_) {}
    }
    // Use raw position for power, clamped for angle
    var rect = els.canvas.getBoundingClientRect();
    var clientX = e.clientX || (e.changedTouches && e.changedTouches[0].clientX);
    var clientY = e.clientY || (e.changedTouches && e.changedTouches[0].clientY);
    var rawPos = { x: clientX - rect.left, y: clientY - rect.top };
    aimRaw = rawPos;
    aimCurrent = clampToCanvas(rawPos);
    shoot();
    e.preventDefault();
  }

  function shoot() {
    // Power based on raw drag distance (unclamped = full power even at edge)
    var rawDist = Math.sqrt(
      Math.pow(aimStart.x - aimRaw.x, 2) + Math.pow(aimStart.y - aimRaw.y, 2)
    );
    // Angle based on clamped visual position
    var dx = aimStart.x - aimCurrent.x;
    var dy = aimStart.y - aimCurrent.y;
    var angle = Math.atan2(dy, dx);
    // Power based on raw distance (allows full power even when dragging to edge)
    var power = Math.min(rawDist / 150, 1);
    ball.vx = Math.cos(angle) * power * maxPower;
    ball.vy = Math.sin(angle) * power * maxPower;
    ball.stopped = false;
    strokes++;
    updateHUD();
    sfx("blip");
    vibrate(10);
  }

  function getSurfaceAt(x, y) {
    var h = HOLES[currentHole];
    var cw = els.canvas.width / (window.devicePixelRatio || 1);
    var ch = els.canvas.height / (window.devicePixelRatio || 1);
    var nx = x / cw;
    var ny = y / ch;
    for (var i = 0; i < h.obstacles.length; i++) {
      var o = h.obstacles[i];
      if (nx >= o.x && nx <= o.x + o.w && ny >= o.y && ny <= o.y + o.h) {
        return SURFACES[o.type];
      }
    }
    // Check if near cup (green)
    var cupDx = nx - h.cup.x;
    var cupDy = ny - h.cup.y;
    var cupDist = Math.sqrt(cupDx * cupDx + cupDy * cupDy);
    if (cupDist < 0.04) return SURFACES.green;
    return SURFACES.fairway;
  }

  function checkCup() {
    var h = HOLES[currentHole];
    var cw = els.canvas.width / (window.devicePixelRatio || 1);
    var ch = els.canvas.height / (window.devicePixelRatio || 1);
    var cupX = h.cup.x * cw;
    var cupY = h.cup.y * ch;
    var dx = ball.x - cupX;
    var dy = ball.y - cupY;
    var dist = Math.sqrt(dx * dx + dy * dy);
    var cupRadius = ball.r * 1.5;
    if (dist < cupRadius && Math.abs(ball.vx) < 0.5 && Math.abs(ball.vy) < 0.5) {
      ballInHole = true;
      sinkStart = performance.now();
      ball.vx = 0;
      ball.vy = 0;
      ball.stopped = true;
      holeComplete = true;
      sfx("coin");
      vibrate([0, 50, 50]);
      if (mode === "course") {
        setTimeout(nextHole, 1200);
      } else {
        setTimeout(function () {
          els.overlayOver.classList.remove("gf-overlay--hidden");
        }, 1200);
      }
    }
  }

  function checkWater() {
    var h = HOLES[currentHole];
    var cw = els.canvas.width / (window.devicePixelRatio || 1);
    var ch = els.canvas.height / (window.devicePixelRatio || 1);
    var nx = ball.x / cw;
    var ny = ball.y / ch;
    for (var i = 0; i < h.obstacles.length; i++) {
      var o = h.obstacles[i];
      if (o.type === "water" && nx >= o.x && nx <= o.x + o.w && ny >= o.y && ny <= o.y + o.h) {
        if (!waterPenalty) {
          waterPenalty = true;
          strokes++;
          updateHUD();
          sfx("hit");
          vibrate([0, 80, 80]);
        }
        // Push ball out of water towards tee
        var tx = h.tee.x * cw;
        var ty = h.tee.y * ch;
        var dx = tx - ball.x;
        var dy = ty - ball.y;
        var dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > 10) {
          ball.x += dx * 0.05;
          ball.y += dy * 0.05;
        } else {
          ball.x = tx;
          ball.y = ty;
          ball.vx = 0;
          ball.vy = 0;
          ball.stopped = true;
          waterPenalty = false;
        }
        return true;
      }
    }
    return false;
  }

  function updatePhysics() {
    if (ball.stopped || holeComplete) return;
    if (checkWater()) return;

    // Apply friction based on surface
    var surface = getSurfaceAt(ball.x, ball.y);
    ball.vx *= surface.friction;
    ball.vy *= surface.friction;
    ball.x += ball.vx;
    ball.y += ball.vy;

    // Boundaries
    var cw = els.canvas.width / (window.devicePixelRatio || 1);
    var ch = els.canvas.height / (window.devicePixelRatio || 1);
    var bounced = false;
    if (ball.x - ball.r < 0) { ball.x = ball.r; ball.vx = -ball.vx * 0.3; bounced = true; }
    if (ball.x + ball.r > cw) { ball.x = cw - ball.r; ball.vx = -ball.vx * 0.3; bounced = true; }
    if (ball.y - ball.r < 0) { ball.y = ball.r; ball.vy = -ball.vy * 0.3; bounced = true; }
    if (ball.y + ball.r > ch) { ball.y = ch - ball.r; ball.vy = -ball.vy * 0.3; bounced = true; }
    if (bounced) sfx("blip");

    // Stop threshold
    if (Math.abs(ball.vx) < 0.05 && Math.abs(ball.vy) < 0.05) {
      ball.vx = 0;
      ball.vy = 0;
      ball.stopped = true;
      checkCup();
    }
  }

  // --- Drawing ---
  function draw() {
    var ctx = els.ctx;
    var cw = els.canvas.width / (window.devicePixelRatio || 1);
    var ch = els.canvas.height / (window.devicePixelRatio || 1);
    var h = HOLES[currentHole];

    ctx.clearRect(0, 0, cw, ch);

    // Base fairway
    ctx.fillStyle = SURFACES.fairway.color;
    ctx.fillRect(0, 0, cw, ch);

    // Draw obstacles
    for (var i = 0; i < h.obstacles.length; i++) {
      drawObstacle(ctx, h.obstacles[i], cw, ch);
    }

    // Draw cup (hole)
    drawCup(ctx, h.cup.x * cw, h.cup.y * ch);

    if (ballInHole) {
      // Sink effect: ripple behind ball, ball shrinking into cup
      drawSink(ctx, h.cup.x * cw, h.cup.y * ch);
    } else {
      // Draw ball
      drawBall(ctx);

      // Draw aim line
      if (aiming && ball.stopped) {
        drawAim(ctx);
      }
    }

    // Draw flag on cup
    drawFlag(ctx, h.cup.x * cw, h.cup.y * ch);

    // "¡HOYO!" floating text above everything
    if (ballInHole) {
      drawSinkText(ctx, h.cup.x * cw, h.cup.y * ch);
    }
  }

  // --------- Sink effect (ball in cup): ripple + shrinking ball ---------
  function drawSink(ctx, cupX, cupY) {
    var now = performance.now();
    var elapsed = now - sinkStart;

    // Ripple: expanding ring from the cup (800ms)
    var t2 = Math.min(elapsed / 800, 1);
    if (t2 < 1) {
      var rippleR = ball.r * 1.2 + t2 * ball.r * 5;
      ctx.strokeStyle = "rgba(74, 222, 128, " + (0.7 * (1 - t2)).toFixed(3) + ")";
      ctx.lineWidth = 3 * (1 - t2) + 1;
      ctx.beginPath();
      ctx.arc(cupX, cupY, rippleR, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Ball shrinking into the cup (450ms), drawn on top of the dark hole
    var t = Math.min(elapsed / 450, 1);
    if (t < 1) {
      var r = ball.r * (1 - t);
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(ball.x, ball.y + t * ball.r * 0.4, r, 0, Math.PI * 2);
      ctx.fill();
      // Highlight shrinks too
      ctx.fillStyle = "rgba(255,255,255,0.3)";
      ctx.beginPath();
      ctx.arc(ball.x - r * 0.3, ball.y + t * ball.r * 0.4 - r * 0.3, r * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // --------- "¡HOYO!" floating text (900ms) ---------
  function drawSinkText(ctx, cupX, cupY) {
    var now = performance.now();
    var t = Math.min((now - sinkStart) / 900, 1);
    var rise = t * 40; // sube 40px
    var alpha = t < 0.5 ? 1 : 1 - (t - 0.5) / 0.5;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = "bold 22px 'Segoe UI', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.shadowColor = "rgba(74, 222, 128, 0.9)";
    ctx.shadowBlur = 12;
    ctx.fillStyle = "#4ade80";
    ctx.fillText("\u00A1HOYO!", cupX, cupY - 46 - rise);
    ctx.shadowBlur = 0;
    ctx.restore();
  }

  function drawObstacle(ctx, o, cw, ch) {
    var surface = SURFACES[o.type];
    ctx.fillStyle = surface.color;
    ctx.fillRect(o.x * cw, o.y * ch, o.w * cw, o.h * ch);
    // Border
    ctx.strokeStyle = surface.rough ? "#0f3d0f" : (o.type === "water" ? "#0d47a1" : "#b8956a");
    ctx.lineWidth = 2;
    ctx.strokeRect(o.x * cw, o.y * ch, o.w * cw, o.h * ch);
    // Pattern for water
    if (o.type === "water") {
      ctx.fillStyle = "rgba(255,255,255,0.08)";
      for (var y = o.y * ch; y < (o.y + o.h) * ch; y += 12) {
        for (var x = o.x * cw; x < (o.x + o.w) * cw; x += 12) {
          ctx.fillRect(x + (y / 12 % 2) * 6, y, 4, 4);
        }
      }
    }
    // Pattern for sand
    if (o.type === "sand") {
      ctx.fillStyle = "rgba(184,149,106,0.3)";
      for (var y2 = o.y * ch; y2 < (o.y + o.h) * ch; y2 += 8) {
        for (var x2 = o.x * cw; x2 < (o.x + o.w) * cw; x2 += 8) {
          ctx.fillRect(x2 + (y2 / 8 % 2) * 4, y2, 2, 2);
        }
      }
    }
  }

  function drawCup(ctx, x, y) {
    // Hole shadow
    ctx.fillStyle = "rgba(0,0,0,0.4)";
    ctx.beginPath();
    ctx.ellipse(x, y, ball.r * 1.3, ball.r * 0.7, 0, 0, Math.PI * 2);
    ctx.fill();
    // Hole
    ctx.fillStyle = "#0a0a0a";
    ctx.beginPath();
    ctx.arc(x, y, ball.r * 1.2, 0, Math.PI * 2);
    ctx.fill();
    // Cup rim
    ctx.strokeStyle = "#333";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, ball.r * 1.2, 0, Math.PI * 2);
    ctx.stroke();
  }

  function drawFlag(ctx, x, y) {
    // Flag pole
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y - ball.r * 1.2);
    ctx.lineTo(x, y - 40);
    ctx.stroke();
    // Flag: blinks red/gold while the ball is in the hole
    var flagColor = "#ef4444";
    if (ballInHole) {
      flagColor = Math.floor((performance.now() - sinkStart) / 160) % 2 ? "#ffd166" : "#ef4444";
    }
    ctx.fillStyle = flagColor;
    ctx.beginPath();
    ctx.moveTo(x, y - 40);
    ctx.lineTo(x + 24, y - 34);
    ctx.lineTo(x, y - 28);
    ctx.closePath();
    ctx.fill();
    // Flag number
    ctx.fillStyle = "#fff";
    ctx.font = "bold 10px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(currentHole + 1, x + 12, y - 31);
  }

  function drawBall(ctx) {
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
    ctx.fill();
    // Ball number/stripe
    ctx.strokeStyle = "#ccc";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.r * 0.6, 0, Math.PI * 2);
    ctx.stroke();
    // Highlight
    ctx.fillStyle = "rgba(255,255,255,0.3)";
    ctx.beginPath();
    ctx.arc(ball.x - ball.r * 0.3, ball.y - ball.r * 0.3, ball.r * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawAim(ctx) {
    var dx = aimStart.x - aimCurrent.x;
    var dy = aimStart.y - aimCurrent.y;
    var dist = Math.sqrt(dx * dx + dy * dy);
    var power = Math.min(dist / 150, 1);

    // Line from ball to aim direction
    var angle = Math.atan2(dy, dx);
    var endX = ball.x + Math.cos(angle) * Math.min(dist * 2, 300);
    var endY = ball.y + Math.sin(angle) * Math.min(dist * 2, 300);

    ctx.strokeStyle = "rgba(74,222,128,0.9)";
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(ball.x, ball.y);
    ctx.lineTo(endX, endY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Arrow at end
    ctx.fillStyle = "rgba(74,222,128,0.9)";
    ctx.beginPath();
    ctx.moveTo(endX, endY);
    ctx.lineTo(endX - Math.cos(angle - 0.4) * 12, endY - Math.sin(angle - 0.4) * 12);
    ctx.lineTo(endX - Math.cos(angle + 0.4) * 12, endY - Math.sin(angle + 0.4) * 12);
    ctx.closePath();
    ctx.fill();

    // Power bar
    if (els.aimPowerFill) {
      els.aimPowerFill.style.width = (power * 100) + "%";
    }
  }

  function gameLoop() {
    if (!paused) {
      updatePhysics();
    }
    draw();
    requestAnimationFrame(gameLoop);
  }

  function init() {
    cache();
    syncModeBtns();
    updateStartRecord();

    // Mode buttons
    document.querySelectorAll(".gf-mode__btn").forEach(function (b) {
      b.addEventListener("click", function () {
        var m = b.getAttribute("data-mode");
        if (m !== mode) { setMode(m); sfx("blip"); }
      });
    });

    // Play
    els.btnPlay.addEventListener("click", function () {
      if (mode === "course") {
        currentHole = 0;
        totalStrokes = 0;
        showHoleIntro();
      } else {
        startHole();
      }
      els.overlayStart.classList.add("gf-overlay--hidden");
      sfx("blip");
    });

    // Hole intro buttons
    els.btnHoleStart.addEventListener("click", function () {
      startHole();
      els.overlayHole.classList.add("gf-overlay--hidden");
    });
    els.btnHoleSkip.addEventListener("click", skipHole);

    // Retry
    els.btnRetry.addEventListener("click", function () {
      if (mode === "course") {
        currentHole = 0;
        totalStrokes = 0;
        showHoleIntro();
      } else {
        initHole();
      }
      els.overlayOver.classList.add("gf-overlay--hidden");
      els.btnResult.classList.add("gf-result--hidden");
      sfx("blip");
    });

    // Cambiar modo
    els.btnModes.addEventListener("click", function () {
      els.overlayOver.classList.add("gf-overlay--hidden");
      els.btnResult.classList.add("gf-result--hidden");
      els.overlayStart.classList.remove("gf-overlay--hidden");
      sfx("blip");
    });

    // Result
    els.btnResult.addEventListener("click", function () {
      els.overlayOver.classList.remove("gf-overlay--hidden");
      els.btnResult.classList.add("gf-result--hidden");
    });

    // Input
    var wrap = document.getElementById("gf-canvas-wrap");
    wrap.addEventListener("pointerdown", onPointerDown);
    wrap.addEventListener("pointermove", onPointerMove);
    wrap.addEventListener("pointerup", onPointerUp);
    wrap.addEventListener("pointercancel", function () { aiming = false; });
    wrap.addEventListener("pointerleave", function () { aiming = false; });

    // Pause
    els.btnPause.addEventListener("click", function () { if (paused) resume(); else pause(); });
    els.btnResume.addEventListener("click", resume);
    els.btnPauseNew.addEventListener("click", function () { paused = false; if (mode === "course") { currentHole = 0; totalStrokes = 0; } initHole(); els.overlayPause.classList.add("gf-overlay--hidden"); sfx("blip"); });

    // Mute
    els.muteBtn.addEventListener("click", function () {
      if (typeof S.toggle === "function") S.toggle();
      var muted = typeof S.isMuted === "function" ? S.isMuted() : false;
      els.muteBtn.textContent = "Sonido: " + (muted ? "OFF" : "ON");
    });

    // Initial
    els.overlayStart.classList.remove("gf-overlay--hidden");
    els.overlayHole.classList.add("gf-overlay--hidden");
    els.overlayOver.classList.add("gf-overlay--hidden");
    requestAnimationFrame(gameLoop);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();