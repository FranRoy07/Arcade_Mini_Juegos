/* Penales / Tanda de Penaltis — rediseño: tiro en arco (clic/drag), keeper en arco, zonas 3x3 visuales */
(function () {
  "use strict";

  var A = window.Arcade || {};
  var sound = A.sound || {};

  function sfx(name) {
    if (typeof sound[name] === "function") { try { sound[name](); } catch (e) {} }
  }
  function vibrate(ms) {
    if (typeof A.vibrate === "function") { try { A.vibrate(ms); } catch (e) {} }
  }

  var DIFFS = {
    easy:   { name: "Fácil",   saveRate: 0.25 },
    normal: { name: "Normal",  saveRate: 0.45 },
    hard:   { name: "Difícil", saveRate: 0.65 }
  };

  function winsKey() { return "penales_wins_" + diff; }

  var MODES = {
    tirador:  { name: "Tirador",  sides: ["shoot"] },
    arquero:  { name: "Arquero",  sides: ["save"] },
    completo: { name: "Completo", sides: ["shoot", "save"] },
    p2:       { name: "2 Jugadores", sides: ["shoot", "save"] }
  };

  var els = {};
  var mode = "tirador";
  var diff = "easy";
  var round = 1;
  var maxRounds = 5;
  var suddenDeath = false;
  var score = { p1: 0, p2: 0 };
  var currentSide = "shoot";
  var p2Turn = 0;
  var roundOver = false;
  var animating = false;
  var paused = false;
  var resultDelay = null;
  var oldWins = A.storage ? A.storage.getNum("penales_wins", 0) : 0;
  var wins = A.storage ? A.storage.getNum(winsKey(), oldWins) : 0;
  if (oldWins && !A.storage.getNum(winsKey(), 0)) A.storage.set(winsKey(), oldWins);

  // 9 zonas (3x3): índices 0-8
  // 0 1 2
  // 3 4 5
  // 6 7 8
  var ZONES = [
    { x: 18, y: 18 },   // top-left
    { x: 50, y: 18 },   // top-center
    { x: 82, y: 18 },   // top-right
    { x: 18, y: 50 },   // middle-left
    { x: 50, y: 50 },   // center
    { x: 82, y: 50 },   // middle-right
    { x: 18, y: 82 },   // bottom-left
    { x: 50, y: 82 },   // bottom-center
    { x: 82, y: 82 }    // bottom-right
  ];

  // Posiciones del balón: % del goalbox (boca del arco x 20-80%, y 10-80%)
  // Punto de penal: 50%, 92.5% (cy=185/200)
  // Zonas meta: x = 20 + z.x*0.6, y = 10 + z.y*0.7
  function zoneToBallPos(z) {
    return { x: 20 + z.x * 0.6, y: 10 + z.y * 0.7 };
  }

  // Arquero: columnas 30/50/70%, filas según zona (top 22%, mid 45%, bot 68%)
  // base del keeper = centro del arco (45%); top = y% del goalbox; centrado con translate(-50%, -50%)
  function zoneToKeeperPos(z) {
    var col = z % 3; // 0,1,2
    var row = Math.floor(z / 3); // 0,1,2
    var x = 30 + col * 20; // 30, 50, 70
    var y = 22 + row * 23; // 22, 45, 68 (centros de las zonas 3x3)
    return { x: x, y: y, col: col };
  }

  function cache() {
    els.hudP1 = document.getElementById("hud-p1");
    els.hudP2 = document.getElementById("hud-p2");
    els.hudRound = document.getElementById("hud-round");
    els.stat1Label = document.getElementById("stat1-label");
    els.stat2Label = document.getElementById("stat2-label");
    els.stat3Label = document.getElementById("stat3-label");
    els.btnMute = document.getElementById("btn-mute");
    els.btnPause = document.getElementById("btn-pause");
    els.ball = document.getElementById("ball");
    els.keeper = document.getElementById("keeper");
    els.zones = document.getElementById("zones");
    els.status = document.getElementById("status");
    els.overlayStart = document.getElementById("overlay-start");
    els.overlayOver = document.getElementById("overlay-over");
    els.overlayPause = document.getElementById("overlay-pause");
    els.btnStart = document.getElementById("btn-start");
    els.btnNext = document.getElementById("btn-next");
    els.btnView = document.getElementById("btn-view");
    els.btnResult = document.getElementById("btn-result");
    els.overKicker = document.getElementById("over-kicker");
    els.overTitle = document.getElementById("over-title");
    els.overText = document.getElementById("over-text");
    els.overBest = document.getElementById("over-best");
    els.goalhit = document.getElementById("goalhit");
    els.btnResume = document.getElementById("btn-resume");
    els.btnPauseNew = document.getElementById("btn-pause-new");

    // Red: generar líneas
    var netV = document.getElementById("net-vertical");
    var netH = document.getElementById("net-horizontal");
    if (netV && netH) {
      for (var i = 1; i <= 5; i++) {
        var x = 60 + i * 30;
        var line = document.createElementNS("http://www.w3.org/2000/svg", "line");
        line.setAttribute("x1", x); line.setAttribute("y1", 20);
        line.setAttribute("x2", x); line.setAttribute("y2", 160);
        netV.appendChild(line);
      }
      for (var j = 1; j <= 4; j++) {
        var y = 20 + j * 28;
        var line = document.createElementNS("http://www.w3.org/2000/svg", "line");
        line.setAttribute("x1", 60); line.setAttribute("y1", y);
        line.setAttribute("x2", 240); line.setAttribute("y2", y);
        netH.appendChild(line);
      }
    }

    // Crear 9 zonas visuales (no interactivas)
    els.zoneEls = [];
    for (var k = 0; k < 9; k++) {
      var div = document.createElement("div");
      div.className = "pn-zone";
      div.setAttribute("data-zone", k);
      els.zones.appendChild(div);
      els.zoneEls.push(div);
    }
  }

  function syncDiffBtns() {
    var btns = document.querySelectorAll(".pn-diff__btn");
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.toggle("is-active", btns[i].getAttribute("data-diff") === diff);
    }
  }

  function syncModeBtns() {
    var btns = document.querySelectorAll(".pn-mode__btn");
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.toggle("is-active", btns[i].getAttribute("data-mode") === mode);
    }
    document.getElementById("help-tirador").classList.toggle("pn-hidden", mode !== "tirador");
    document.getElementById("help-arquero").classList.toggle("pn-hidden", mode !== "arquero");
    document.getElementById("help-completo").classList.toggle("pn-hidden", mode !== "completo");
    document.getElementById("help-p2").classList.toggle("pn-hidden", mode !== "p2");
  }

  function setMode(m) {
    mode = m;
    syncModeBtns();
    round = 1;
    suddenDeath = false;
    score = { p1: 0, p2: 0 };
    p2Turn = 0;
    currentSide = MODES[mode].sides[0];
    updateHudLabels();
    syncHud();
    resetZones();
    els.status.textContent = getStartMessage();
  }

  function updateHudLabels() {
    if (mode === "p2") {
      els.stat1Label.textContent = "Jugador 1";
      els.stat2Label.textContent = "Jugador 2";
    } else if (mode === "arquero") {
      els.stat1Label.textContent = "Tú (Arquero)";
      els.stat2Label.textContent = "CPU (Tirador)";
    } else if (mode === "tirador") {
      els.stat1Label.textContent = "Tú (Tirador)";
      els.stat2Label.textContent = "CPU (Arquero)";
    } else {
      els.stat1Label.textContent = "Tus Goles";
      els.stat2Label.textContent = "CPU Goles";
    }
    els.stat3Label.textContent = "Ronda";
  }

  function getStartMessage() {
    if (mode === "p2") return "Jugador 1 tira. Tocá el arco.";
    if (mode === "arquero") return "CPU patea. Tocá zona para atajar.";
    if (mode === "tirador") return "Tocá el arco donde quieras patear.";
    return "Ronda 1: Tirador. Tocá el arco.";
  }

  function syncHud() {
    els.hudP1.textContent = score.p1;
    els.hudP2.textContent = score.p2;
    els.hudRound.textContent = round + (suddenDeath ? " SD" : "");
  }

  function resetZones() {
    for (var i = 0; i < els.zoneEls.length; i++) {
      var zn = els.zoneEls[i];
      zn.classList.remove("pn-zone--hover", "pn-zone--goal", "pn-zone--save");
    }
  }

  function enableZones(enable) {
    // visual only; interaction controlled by goalhit pointer events
    for (var i = 0; i < els.zoneEls.length; i++) {
      els.zoneEls[i].style.pointerEvents = enable ? "none" : "none";
      if (!enable) els.zoneEls[i].classList.add("pn-zone--disabled");
      else els.zoneEls[i].classList.remove("pn-zone--disabled");
    }
    els.goalhit.style.pointerEvents = enable ? "auto" : "none";
  }

  // ---------------------------- Pause ----------------------------
  function pause() {
    if (animating || paused) return;
    paused = true;
    els.btnPause.textContent = "▶ Seguir";
    els.overlayPause.classList.remove("pn-overlay--hidden");
  }

  function resume() {
    if (!paused) return;
    paused = false;
    els.btnPause.textContent = "⏸ Pausa";
    els.overlayPause.classList.add("pn-overlay--hidden");
  }

  // ---- Pointer interaction on goalhit ----
  var pointerActive = false;
  var pointerStartX = 0;
  var pointerStartY = 0;
  var hasMoved = false;
  var currentHoverZone = -1;

  function getZoneFromPoint(clientX, clientY) {
    var rect = els.goalhit.getBoundingClientRect();
    var relX = (clientX - rect.left) / rect.width; // 0-1
    var relY = (clientY - rect.top) / rect.height; // 0-1
    // Clamp
    relX = Math.max(0, Math.min(1, relX));
    relY = Math.max(0, Math.min(1, relY));
    var col = Math.floor(relX * 3);
    var row = Math.floor(relY * 3);
    col = Math.max(0, Math.min(2, col));
    row = Math.max(0, Math.min(2, row));
    return row * 3 + col;
  }

  function updateHoverZone(zone) {
    if (zone === currentHoverZone) return;
    if (currentHoverZone >= 0) {
      els.zoneEls[currentHoverZone].classList.remove("pn-zone--hover");
    }
    currentHoverZone = zone;
    if (zone >= 0) {
      els.zoneEls[zone].classList.add("pn-zone--hover");
    }
  }

  function onPointerDown(e) {
    if (animating || paused) return;
    if (e.button !== 0 && e.buttons !== 1 && e.type !== "touchstart") return;
    pointerActive = true;
    hasMoved = false;
    var pt = e.touches ? e.touches[0] : e;
    pointerStartX = pt.clientX;
    pointerStartY = pt.clientY;
    var zone = getZoneFromPoint(pt.clientX, pt.clientY);
    updateHoverZone(zone);
    // Capture pointer for drag
    if (els.goalhit.setPointerCapture) {
      try { els.goalhit.setPointerCapture(e.pointerId || 1); } catch (_) {}
    }
    // Prevent scroll
    e.preventDefault();
  }

  function onPointerMove(e) {
    if (!pointerActive || animating || paused) return;
    var pt = e.touches ? e.touches[0] : e;
    var dx = pt.clientX - pointerStartX;
    var dy = pt.clientY - pointerStartY;
    if (!hasMoved && (Math.abs(dx) > 4 || Math.abs(dy) > 4)) {
      hasMoved = true;
    }
    var zone = getZoneFromPoint(pt.clientX, pt.clientY);
    updateHoverZone(zone);
  }

  function onPointerUp(e) {
    if (!pointerActive) return;
    pointerActive = false;
    if (els.goalhit.releasePointerCapture) {
      try { els.goalhit.releasePointerCapture(e.pointerId || 1); } catch (_) {}
    }
    // Tap o drag release -> disparar
    var pt = e.changedTouches ? e.changedTouches[0] : e;
    var zone = getZoneFromPoint(pt.clientX, pt.clientY);
    updateHoverZone(-1); // clear hover
    if (!animating) {
      onZoneClick(zone);
    }
  }

  function onZoneClick(zone) {
    if (animating || paused) return;
    if (currentSide === "shoot") {
      shoot(zone);
    } else {
      save(zone);
    }
  }

  function shoot(zone) {
    animating = true;
    enableZones(false);
    // Marcar zona seleccionada visual
    els.zoneEls[zone].classList.add("pn-zone--hover"); // reuse hover as selected preview
    els.status.textContent = "¡Pateando...!";

    // CPU keeper decide
    var saveRate = DIFFS[diff].saveRate;
    var cpuSave = Math.random() < saveRate;
    var keeperZone = cpuSave ? zone : pickOtherZone(zone);

    // Animar arquero
    var kp = zoneToKeeperPos(keeperZone);
    els.keeper.style.left = kp.x + "%";
    els.keeper.style.top = kp.y + "%";
    // Clase de dive
    els.keeper.classList.remove("pn-keeper--dive-left", "pn-keeper--dive-right", "pn-keeper--dive-center");
    if (kp.col === 0) els.keeper.classList.add("pn-keeper--dive-left");
    else if (kp.col === 2) els.keeper.classList.add("pn-keeper--dive-right");
    else els.keeper.classList.add("pn-keeper--dive-center");

    // Animar balón
    var bp = zoneToBallPos(ZONES[zone]);
    els.ball.style.left = bp.x + "%";
    els.ball.style.top = bp.y + "%";

    setTimeout(function () {
      if (paused) return;
      var goal = !cpuSave;
      resolveShot(zone, keeperZone, goal);
    }, 700);
  }

  function save(zone) {
    animating = true;
    enableZones(false);
    els.zoneEls[zone].classList.add("pn-zone--hover");
    els.status.textContent = "¡Atajando...!";

    var shooterZone = Math.floor(Math.random() * 9);
    var saved = (zone === shooterZone);

    var kp = zoneToKeeperPos(zone);
    els.keeper.style.left = kp.x + "%";
    els.keeper.style.top = kp.y + "%";
    els.keeper.classList.remove("pn-keeper--dive-left", "pn-keeper--dive-right", "pn-keeper--dive-center");
    if (kp.col === 0) els.keeper.classList.add("pn-keeper--dive-left");
    else if (kp.col === 2) els.keeper.classList.add("pn-keeper--dive-right");
    else els.keeper.classList.add("pn-keeper--dive-center");

    var bp = zoneToBallPos(ZONES[shooterZone]);
    els.ball.style.left = bp.x + "%";
    els.ball.style.top = bp.y + "%";

    setTimeout(function () {
      if (paused) return;
      resolveSave(zone, shooterZone, saved);
    }, 700);
  }

  function resolveShot(shooterZone, keeperZone, goal) {
    animating = false;
    // Marcar visual: zona tirador = goal/save, zona keeper = opuesto
    els.zoneEls[shooterZone].classList.remove("pn-zone--hover");
    els.zoneEls[shooterZone].classList.add(goal ? "pn-zone--goal" : "pn-zone--save");
    els.zoneEls[keeperZone].classList.add(goal ? "pn-zone--save" : "pn-zone--goal");

    var p1scores = false;
    if (mode === "p2") {
      p1scores = goal ? (p2Turn === 0) : (p2Turn === 1);
    } else {
      p1scores = goal;
    }
    if (p1scores) {
      score.p1++; sfx("coin"); vibrate(30);
      els.status.textContent = goal ? ("¡GOL! " + score.p1 + " - " + score.p2) : ("ATAJADA. " + score.p1 + " - " + score.p2);
    } else {
      score.p2++; sfx("hit"); vibrate([0, 30, 40]);
      els.status.textContent = goal ? ("¡GOL! " + score.p1 + " - " + score.p2) : ("ATAJADA. " + score.p1 + " - " + score.p2);
    }
    syncHud();
    advanceTurn();
  }

  function resolveSave(keeperZone, shooterZone, saved) {
    animating = false;
    els.zoneEls[keeperZone].classList.remove("pn-zone--hover");
    els.zoneEls[keeperZone].classList.add(saved ? "pn-zone--goal" : "pn-zone--save");
    els.zoneEls[shooterZone].classList.add(saved ? "pn-zone--save" : "pn-zone--goal");

    var p1scores = false;
    if (mode === "p2") {
      p1scores = saved ? (p2Turn === 1) : (p2Turn === 0);
    } else {
      p1scores = saved;
    }
    if (p1scores) {
      score.p1++; sfx("coin"); vibrate(30);
      els.status.textContent = saved ? ("¡ATAJADA! " + score.p1 + " - " + score.p2) : ("GOL CPU. " + score.p1 + " - " + score.p2);
    } else {
      score.p2++; sfx("hit"); vibrate([0, 30, 40]);
      els.status.textContent = saved ? ("¡ATAJADA! " + score.p1 + " - " + score.p2) : ("GOL CPU. " + score.p1 + " - " + score.p2);
    }
    syncHud();
    advanceTurn();
  }

  function advanceTurn() {
    var sides = MODES[mode].sides;
    var isP2 = mode === "p2";

    if (isP2) {
      var nextTurn = 1 - p2Turn;
      var isShoot = nextTurn === 0;
      if (p2Turn === 1 && isShoot) {
        p2Turn = 0;
        currentSide = "shoot";
        finishRound();
        return;
      }
      p2Turn = nextTurn;
      currentSide = isShoot ? "shoot" : "save";
      els.status.textContent = "Jugador " + (p2Turn + 1) + " " + (isShoot ? "tira" : "ataja") + ". Tocá el arco.";
      enableZones(true);
      resetZones();
      resetBallKeeper();
    } else if (mode === "completo") {
      if (currentSide === "shoot") {
        currentSide = "save";
        els.status.textContent = "Ahora atajá. Tocá zona del arco.";
        enableZones(true);
        resetZones();
        resetBallKeeper();
      } else {
        finishRound();
      }
    } else {
      finishRound();
    }
  }

  function finishRound() {
    round++;
    if (round > maxRounds && !suddenDeath) {
      checkMatchOver();
      return;
    }
    if (suddenDeath && score.p1 !== score.p2) {
      showMatchOver();
      return;
    }
    if (suddenDeath) {
      els.status.textContent = "Muerte súbita - Ronda " + round + ". Empate " + score.p1 + "-" + score.p2;
    } else {
      els.status.textContent = "Ronda " + round + ". " + getSideLabel();
    }
    currentSide = MODES[mode].sides[0];
    syncHud();
    enableZones(true);
    resetZones();
    resetBallKeeper();
  }

  function getSideLabel() {
    if (mode === "completo") return "Tirador. Tocá el arco.";
    if (mode === "tirador") return "Tirador. Tocá el arco.";
    if (mode === "arquero") return "Arquero. Tocá zona.";
    return "Jugador 1 tira.";
  }

  function checkMatchOver() {
    if (score.p1 > score.p2) {
      showMatchOver("¡Ganaste " + score.p1 + "-" + score.p2 + "!");
    } else if (score.p2 > score.p1) {
      showMatchOver("Perdiste " + score.p1 + "-" + score.p2);
    } else {
      suddenDeath = true;
      round = maxRounds + 1;
      els.status.textContent = "Empate " + score.p1 + "-" + score.p2 + ". ¡Muerte súbita!";
      currentSide = MODES[mode].sides[0];
      syncHud();
      enableZones(true);
      resetZones();
      resetBallKeeper();
    }
  }

  function showMatchOver(msg) {
    roundOver = true;
    var isP2 = mode === "p2";
    var kicker = (score.p1 > score.p2) ? "¡Victoria!" : (score.p1 < score.p2 ? "Derrota" : "Empate");
    var title = isP2
      ? (score.p1 > score.p2 ? "¡Jugador 1 gana!" : "¡Jugador 2 gana!")
      : (score.p1 > score.p2 ? "¡Ganaste la tanda!" : "CPU gana la tanda");
    var detail = "Marcador final: " + score.p1 + " - " + score.p2;
    if (suddenDeath) detail += " (muerte súbita)";

    els.overKicker.textContent = kicker;
    els.overKicker.classList.toggle("is-win", score.p1 > score.p2);
    els.overKicker.classList.toggle("is-lose", score.p1 < score.p2);
    els.overKicker.classList.toggle("is-push", score.p1 === score.p2);
    els.overTitle.textContent = title;
    els.overText.textContent = detail;
    els.overBest.textContent = "Rondas: " + (round - 1);
    els.btnNext.textContent = "Revancha";

    if (resultDelay) clearTimeout(resultDelay);
    resultDelay = setTimeout(function () {
      if (paused) return;
      els.overlayOver.classList.remove("pn-overlay--hidden");
    }, 1000);

    if (score.p1 > score.p2) {
      var best = A.storage ? A.storage.getNum(winsKey(), 0) : 0;
      if (A.storage) A.storage.set(winsKey(), best + 1);
    }
  }

  function resetBallKeeper() {
    // Balón al punto de penal (50%, 92.5%)
    els.ball.style.left = "50%";
    els.ball.style.top = "92.5%";
    // Arquero al centro del arco (50%, 45%)
    els.keeper.style.left = "50%";
    els.keeper.style.top = "45%";
    els.keeper.classList.remove("pn-keeper--dive-left", "pn-keeper--dive-right", "pn-keeper--dive-center");
  }

  function pickOtherZone(exclude) {
    var z;
    do { z = Math.floor(Math.random() * 9); } while (z === exclude);
    return z;
  }

  function startMatch() {
    round = 1;
    suddenDeath = false;
    score = { p1: 0, p2: 0 };
    p2Turn = 0;
    currentSide = MODES[mode].sides[0];
    roundOver = false;
    paused = false;
    updateHudLabels();
    syncHud();
    resetZones();
    enableZones(true);
    resetBallKeeper();
    els.overlayOver.classList.add("pn-overlay--hidden");
    els.overlayStart.classList.add("pn-overlay--hidden");
    els.overlayPause.classList.add("pn-overlay--hidden");
    els.btnPause.textContent = "⏸ Pausa";
    els.status.textContent = getStartMessage();
    sfx("blip");
  }

  function init() {
    cache();
    syncDiffBtns();
    syncModeBtns();
    updateHudLabels();
    syncHud();
    resetZones();
    resetBallKeeper();

    // Mode buttons
    document.querySelectorAll(".pn-mode__btn").forEach(function (b) {
      b.addEventListener("click", function () {
        var m = b.getAttribute("data-mode");
        if (m === mode) return;
        setMode(m);
        sfx("blip");
      });
    });

    // Diff buttons
    document.querySelectorAll(".pn-diff__btn").forEach(function (b) {
      b.addEventListener("click", function () {
        var d = b.getAttribute("data-diff");
        if (d === diff) return;
        diff = d;
        syncDiffBtns();
        sfx("blip");
      });
    });

    // Start button
    document.getElementById("btn-start").addEventListener("click", function () {
      startMatch();
    });

    // Next button (overlay-over)
    els.btnNext.addEventListener("click", function () {
      els.overlayOver.classList.add("pn-overlay--hidden");
      els.btnResult.classList.add("pn-result--hidden");
      startMatch();
    });

    // View/Result buttons
    els.btnView.addEventListener("click", function () {
      els.overlayOver.classList.add("pn-overlay--hidden");
      els.btnResult.classList.remove("pn-result--hidden");
    });
    els.btnResult.addEventListener("click", function () {
      els.overlayOver.classList.remove("pn-overlay--hidden");
      els.btnResult.classList.add("pn-result--hidden");
    });

    // Goalhit pointer events (click + drag)
    els.goalhit.addEventListener("pointerdown", onPointerDown);
    els.goalhit.addEventListener("pointermove", onPointerMove);
    els.goalhit.addEventListener("pointerup", onPointerUp);
    els.goalhit.addEventListener("pointercancel", function () { pointerActive = false; updateHoverZone(-1); });
    els.goalhit.addEventListener("pointerleave", function () { if (!pointerActive) updateHoverZone(-1); });
    // Touch fallback (for older mobile)
    els.goalhit.addEventListener("touchstart", onPointerDown, { passive: false });
    els.goalhit.addEventListener("touchmove", onPointerMove, { passive: false });
    els.goalhit.addEventListener("touchend", onPointerUp);
    els.goalhit.addEventListener("touchcancel", function () { pointerActive = false; updateHoverZone(-1); });

    // Mute
    els.btnMute.addEventListener("click", function () {
      if (typeof sound.toggle === "function") sound.toggle();
      var muted = typeof sound.isMuted === "function" ? sound.isMuted() : false;
      els.btnMute.textContent = "Sonido: " + (muted ? "OFF" : "ON");
    });

    // Pause
    els.btnPause.addEventListener("click", function () { if (paused) resume(); else pause(); });
    els.btnResume.addEventListener("click", resume);
    els.btnPauseNew.addEventListener("click", function () { paused = false; startMatch(); });

    // Initial state
    els.overlayStart.classList.remove("pn-overlay--hidden");
    els.overlayOver.classList.add("pn-overlay--hidden");
    els.status.textContent = "Seleccioná modo y dificultad para empezar.";
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();