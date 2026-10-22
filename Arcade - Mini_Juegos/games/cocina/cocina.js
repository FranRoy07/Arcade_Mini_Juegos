/* =====================================================================
   COCINA — Gestión de pedidos.
   Tocá un pedido, después los ingredientes en el orden de la receta.

   Modos: Clásico (supervivencia), Contrarreloj (reloj + segundos por
   plato), Niveles (meta de platos por nivel), Zen (sin vidas ni fin) y
   2 Jugadores (duelo por tandas de 60 s).

   Dificultad (Fácil/Normal/Difícil): vidas, penalización por error y
   ritmo de los pedidos. Récord por combinación modo+dificultad.
   ===================================================================== */
(function () {
  "use strict";

  var A = window.Arcade || {};
  var S = A.sound || { blip: function () {}, coin: function () {}, hit: function () {}, power: function () {}, over: function () {}, win: function () {} };
  var vibrate = A.vibrate || function () {};
  var toast = A.toast || function () {};

  var MAX_ORDERS = 3;
  var LEVEL_TARGET_BASE = 4;   // platos del nivel 1 en modo Niveles
  var P2_SHIFT = 60;           // segundos por tanda en 2 Jugadores

  var DIFFS = {
    easy:   { name: "Fácil",   lives: 5, wrongPenalty: 1500, timeMul: 1.25, spawnMul: 1.25, servePerLevel: 6, timedStart: 100, timedPerPlate: 4 },
    normal: { name: "Normal",  lives: 3, wrongPenalty: 2000, timeMul: 1.00, spawnMul: 1.00, servePerLevel: 5, timedStart: 90,  timedPerPlate: 3 },
    hard:   { name: "Difícil", lives: 2, wrongPenalty: 2500, timeMul: 0.80, spawnMul: 0.80, servePerLevel: 4, timedStart: 80,  timedPerPlate: 2 }
  };

  var MODES = {
    classic: { name: "Clásico",      desc: "Supervivencia: serví sin perder tus vidas.",              record: "points", usesLives: true,  clock: false },
    timed:   { name: "Contrarreloj", desc: "Tenés un reloj; cada plato suma segundos. ¡Aguantá!",     record: "points", usesLives: false, clock: true  },
    levels:  { name: "Niveles",      desc: "Cumplí la meta de platos de cada nivel para avanzar.",     record: "level",  usesLives: true,  clock: false },
    zen:     { name: "Zen",          desc: "Sin vidas ni fin. Practicá recetas a tu ritmo.",           record: "points", usesLives: false, clock: false },
    p2:      { name: "2 Jugadores",  desc: "Duelo por tandas: cada uno juega 60 s y gana el de más puntos.", record: "points", usesLives: false, clock: true }
  };

  var INGS = [
    { id: "pan", emoji: "\uD83C\uDF5E", name: "Pan" },
    { id: "carne", emoji: "\uD83E\uDD69", name: "Carne" },
    { id: "queso", emoji: "\uD83E\uDDC0", name: "Queso" },
    { id: "lechuga", emoji: "\uD83E\uDD6C", name: "Lechuga" },
    { id: "tomate", emoji: "\uD83C\uDF45", name: "Tomate" },
    { id: "huevo", emoji: "\uD83E\uDD5A", name: "Huevo" }
  ];
  var ING_BY_ID = {};
  INGS.forEach(function (g) { ING_BY_ID[g.id] = g; });

  var els = {
    score: document.getElementById("hud-score"),
    scoreLabel: document.getElementById("score-label"),
    level: document.getElementById("hud-level"),
    combo: document.getElementById("hud-combo"),
    statCombo: document.getElementById("stat-combo"),
    statClock: document.getElementById("stat-clock"),
    clockLabel: document.getElementById("clock-label"),
    hudClock: document.getElementById("hud-clock"),
    statLives: document.getElementById("stat-lives"),
    lives: document.getElementById("hud-lives"),
    orders: document.getElementById("orders"),
    traySlots: document.getElementById("tray-slots"),
    kb: document.getElementById("kb"),
    btnPause: document.getElementById("btn-pause"),
    btnMute: document.getElementById("btn-mute"),
    overlayStart: document.getElementById("overlay-start"),
    overlayOver: document.getElementById("overlay-over"),
    overlayPause: document.getElementById("overlay-pause"),
    overlayTurn: document.getElementById("overlay-turn"),
    modeDesc: document.getElementById("mode-desc"),
    startRecord: document.getElementById("start-record"),
    overKicker: document.getElementById("over-kicker"),
    overTitle: document.getElementById("over-title"),
    overText: document.getElementById("over-text"),
    overBest: document.getElementById("over-best"),
    btnPlay: document.getElementById("btn-play"),
    btnRetry: document.getElementById("btn-retry"),
    btnView: document.getElementById("btn-view"),
    btnResult: document.getElementById("btn-result"),
    btnResume: document.getElementById("btn-resume"),
    btnPauseNew: document.getElementById("btn-pause-new"),
    btnPauseEnd: document.getElementById("btn-pause-end"),
    btnModes: document.getElementById("btn-modes"),
    btnModesPause: document.getElementById("btn-modes-pause"),
    turnKicker: document.getElementById("turn-kicker"),
    turnTitle: document.getElementById("turn-title"),
    turnText: document.getElementById("turn-text"),
    btnTurn: document.getElementById("btn-turn")
  };
  if (!els.orders) return;

  var mode = "classic";
  var diff = "normal";

  var score = 0;
  var level = 1;
  var combo = 0;
  var lives = DIFFS[diff].lives;
  var served = 0;
  var levelServed = 0;
  var clock = 0;
  var best = 0;

  var p2Turn = 1;
  var p2Scores = [0, 0];
  var shiftPending = false;

  var orders = [];
  var animNodes = [];
  var nextOrderId = 1;
  var selectedId = null;
  var running = false;
  var paused = false;
  var over = false;
  var overlayToken = 0;
  var spawnTimer = null;
  var tickTimer = null;

  // ---------------------------- Records ---------------------------
  function bestKey() {
    if (mode === "classic" && diff === "normal") return "cocina_best";
    return "cocina_best_" + mode + "_" + diff;
  }
  function loadBest() {
    best = A.storage ? A.storage.getNum(bestKey(), 0) : 0;
  }
  function recordIsLevel() { return MODES[mode].record === "level"; }
  function recordValue() { return recordIsLevel() ? level : score; }
  function recordLabel() { return recordIsLevel() ? "Nivel m\u00e1ximo" : "R\u00e9cord"; }
  function recordText(v) { return recordIsLevel() ? ("Nivel " + v) : (v + " pts"); }

  // ---------------------------- Config ----------------------------
  function cfg() {
    var d = DIFFS[diff];
    var recipeLen = Math.min(2 + Math.floor((level - 1) / 2), 6);
    var baseTime = Math.max(5000, 9000 + Math.min(2 + Math.floor((level - 1) / 2), 6) * 1200 - (level - 1) * 500);
    var baseSpawn = Math.max(1800, 4200 - (level - 1) * 250);
    return {
      recipeLen: recipeLen,
      orderTime: Math.round(baseTime * d.timeMul),
      spawnEvery: Math.round(baseSpawn * d.spawnMul)
    };
  }

  function levelTarget(lv) { return LEVEL_TARGET_BASE + (lv - 1); }

  // ----------------------------- HUD ------------------------------
  function syncHud() {
    els.score.textContent = String(score);
    els.level.textContent = String(level);
    els.combo.textContent = "x" + combo;
    els.scoreLabel.textContent = mode === "p2" ? ("P" + p2Turn) : "Puntos";

    if (MODES[mode].usesLives) {
      els.statLives.hidden = false;
      var html = "";
      for (var i = 0; i < DIFFS[diff].lives; i++) {
        html += '<span class="' + (i < lives ? "" : "is-lost") + '">\u2764</span>';
      }
      els.lives.innerHTML = html;
    } else {
      els.statLives.hidden = true;
    }

    if (mode === "levels") {
      els.statClock.hidden = false;
      els.clockLabel.textContent = "Meta";
      els.hudClock.textContent = levelServed + "/" + levelTarget(level);
    } else if (MODES[mode].clock) {
      els.statClock.hidden = false;
      els.clockLabel.textContent = mode === "p2" ? ("Tanda " + p2Turn + "/2") : "Tiempo";
      els.hudClock.textContent = Math.max(0, Math.ceil(clock)) + "s";
    } else {
      els.statClock.hidden = true;
    }
  }

  function updateClock() {
    if (mode === "timed" || mode === "p2") {
      els.hudClock.textContent = Math.max(0, Math.ceil(clock)) + "s";
    }
  }

  function popCombo() {
    els.statCombo.classList.remove("is-hot");
    void els.statCombo.offsetWidth;
    els.statCombo.classList.add("is-hot");
  }

  // ---------------------------- Recipes ---------------------------
  function makeRecipe() {
    var len = cfg().recipeLen;
    var recipe = [];
    for (var i = 0; i < len; i++) {
      var pool = INGS.filter(function (g) { return recipe.length === 0 || recipe[recipe.length - 1] !== g.id; });
      recipe.push(pool[Math.floor(Math.random() * pool.length)].id);
    }
    return recipe;
  }

  // ---------------------------- Orders ----------------------------
  function spawnOrder() {
    if (!running || over) return;
    if (paused) { scheduleSpawn(); return; }
    if (orders.length >= MAX_ORDERS) { scheduleSpawn(); return; }
    var recipe = makeRecipe();
    var o = {
      id: nextOrderId++,
      recipe: recipe,
      step: 0,
      time: cfg().orderTime,
      maxTime: cfg().orderTime,
      fill: null
    };
    orders.push(o);
    if (selectedId === null) selectedId = o.id;
    renderOrders();
    scheduleSpawn();
  }

  function scheduleSpawn() {
    clearTimeout(spawnTimer);
    spawnTimer = setTimeout(spawnOrder, cfg().spawnEvery);
  }

  function getOrder(id) {
    for (var i = 0; i < orders.length; i++) if (orders[i].id === id) return orders[i];
    return null;
  }

  function removeOrder(id, cssClass) {
    var idx = -1;
    for (var i = 0; i < orders.length; i++) if (orders[i].id === id) { idx = i; break; }
    if (idx === -1) return;
    orders.splice(idx, 1);
    if (selectedId === id) selectedId = orders.length ? orders[0].id : null;
    var el = els.orders.querySelector('.ck-order[data-id="' + id + '"]');
    if (el) {
      el.classList.add(cssClass);
      animNodes.push(el);
      (function (node) {
        setTimeout(function () {
          var k = animNodes.indexOf(node);
          if (k !== -1) animNodes.splice(k, 1);
          if (node.parentNode) node.parentNode.removeChild(node);
        }, 340);
      })(el);
    }
    renderOrders();
    renderTray();
  }

  function renderOrders() {
    els.orders.innerHTML = "";
    if (!orders.length) {
      var empty = document.createElement("div");
      empty.className = "ck-orders__empty";
      empty.textContent = "Sin pedidos esper\u00e1...";
      els.orders.appendChild(empty);
      animNodes.forEach(function (n) { els.orders.appendChild(n); });
      return;
    }
    orders.forEach(function (o) {
      var card = document.createElement("div");
      card.className = "ck-order" + (o.id === selectedId ? " is-selected" : "");
      card.setAttribute("data-id", String(o.id));
      card.setAttribute("role", "button");

      var rec = document.createElement("div");
      rec.className = "ck-order__recipe";
      o.recipe.forEach(function (ingId, i) {
        var sp = document.createElement("span");
        sp.className = "ck-order__ing" + (i < o.step ? " is-done" : "");
        sp.textContent = ING_BY_ID[ingId].emoji;
        rec.appendChild(sp);
      });

      var bar = document.createElement("div");
      bar.className = "ck-order__bar";
      var fill = document.createElement("div");
      fill.className = "ck-order__fill";
      bar.appendChild(fill);
      o.fill = fill;
      updateFill(o);

      card.appendChild(rec);
      card.appendChild(bar);
      card.addEventListener("click", function () {
        if (!running || paused || over) return;
        selectedId = o.id;
        renderOrders();
        renderTray();
        S.blip();
      });
      els.orders.appendChild(card);
    });
  }

  function updateFill(o) {
    if (!o.fill) return;
    var pct = Math.max(0, (o.time / o.maxTime) * 100);
    o.fill.style.width = pct + "%";
    o.fill.classList.toggle("is-warn", pct <= 50 && pct > 25);
    o.fill.classList.toggle("is-danger", pct <= 25);
  }

  // ----------------------------- Tray -----------------------------
  function renderTray() {
    var o = getOrder(selectedId);
    els.traySlots.innerHTML = "";
    if (!o) {
      var hint = document.createElement("span");
      hint.className = "ck-tray__hint";
      hint.textContent = "Toc\u00e1 un pedido para empezar";
      els.traySlots.appendChild(hint);
      return;
    }
    o.recipe.forEach(function (ingId, i) {
      var sp = document.createElement("span");
      sp.className = "ck-tray__ing";
      if (i < o.step) {
        sp.textContent = ING_BY_ID[ingId].emoji;
      } else {
        sp.textContent = "?";
        sp.style.opacity = "0.45";
      }
      if (i === o.step) sp.style.outline = "2px solid var(--brand)";
      els.traySlots.appendChild(sp);
    });
  }

  // --------------------------- Gameplay ---------------------------
  function onIngredient(ingId) {
    if (!running || paused || over) return;
    var o = getOrder(selectedId);
    if (!o) {
      if (orders.length) {
        selectedId = orders[0].id;
        o = orders[0];
      } else {
        return;
      }
    }
    var expected = o.recipe[o.step];
    if (ingId === expected) {
      o.step++;
      S.blip();
      if (o.step >= o.recipe.length) {
        serve(o);
        return;
      }
      renderOrders();
      renderTray();
    } else {
      o.time = Math.max(0, o.time - DIFFS[diff].wrongPenalty);
      combo = 0;
      syncHud();
      S.hit();
      vibrate(30);
      var el = els.orders.querySelector('.ck-order[data-id="' + o.id + '"]');
      if (el) {
        el.classList.remove("is-bad");
        void el.offsetWidth;
        el.classList.add("is-bad");
      }
      updateFill(o);
    }
  }

  function serve(o) {
    var bonus = Math.round((o.time / o.maxTime) * 50);
    var comboBonus = Math.min(combo, 10) * 5;
    var points = o.recipe.length * 10 + bonus + comboBonus;
    score += points;
    served++;
    combo++;
    S.coin();
    vibrate(25);
    popCombo();
    toast("\u00a1Plato servido! +" + points);

    if (mode === "timed") {
      clock += DIFFS[diff].timedPerPlate;
    }
    if (mode === "levels") {
      levelServed++;
      if (levelServed >= levelTarget(level)) {
        level++;
        levelServed = 0;
        S.power();
        toast("\u00a1Nivel " + level + "!");
      }
    } else if (served % DIFFS[diff].servePerLevel === 0) {
      level++;
      S.power();
      toast("\u00a1Nivel " + level + "!");
    }

    syncHud();
    removeOrder(o.id, "is-served");
    setTimeout(function () { renderOrders(); renderTray(); }, 360);
  }

  function expire(o) {
    combo = 0;
    removeOrder(o.id, "is-expired");

    if (!MODES[mode].usesLives) {
      S.hit();
      vibrate(40);
      syncHud();
      toast("Se enoj\u00f3 un cliente");
      setTimeout(function () { renderOrders(); renderTray(); }, 360);
      return;
    }

    lives--;
    S.over();
    vibrate(80);
    syncHud();
    toast("\u00a1Se enoj\u00f3 un cliente! -1 vida");
    setTimeout(function () { renderOrders(); renderTray(); }, 360);
    if (lives <= 0) endGame();
  }

  function tick() {
    if (!running || paused || over) return;

    if (MODES[mode].clock) {
      clock -= 0.1;
      if (clock <= 0) {
        clock = 0;
        updateClock();
        onClockEnd();
        return;
      }
    }

    var snapshot = orders.slice();
    for (var i = 0; i < snapshot.length; i++) {
      var o = snapshot[i];
      o.time -= 100;
      if (o.time <= 0) {
        expire(o);
        if (over) return;
      } else {
        updateFill(o);
      }
    }
    updateClock();
  }

  function onClockEnd() {
    if (mode === "timed") { endGame(); return; }
    if (mode === "p2") {
      p2Scores[p2Turn - 1] = score;
      if (p2Turn === 1) {
        openShift(2);
      } else {
        endMatch();
      }
    }
  }

  // ---------------------------- Endgame ---------------------------
  function endGame() {
    if (over) return;
    over = true;
    running = false;
    clearTimeout(spawnTimer);
    stopLoop();

    var val = recordValue();
    var newRecord = val > best;
    if (newRecord) {
      best = val;
      if (A.storage) A.storage.set(bestKey(), best);
    }

    els.overKicker.textContent = "Fin del turno";
    els.overKicker.classList.remove("is-win", "is-lose", "is-push");

    if (mode === "timed") {
      els.overTitle.textContent = "\u00a1Se acab\u00f3 el tiempo!";
      els.overText.textContent = "Serviste " + served + " plato" + (served === 1 ? "" : "s") + " y llegaste al nivel " + level + ". Puntos: " + score + ".";
    } else if (mode === "levels") {
      els.overTitle.textContent = "Se acabaron los clientes";
      els.overText.textContent = "Llegaste al nivel " + level + " del recorrido. Serviste " + served + " plato" + (served === 1 ? "" : "s") + ".";
    } else if (mode === "zen") {
      els.overTitle.textContent = "Fin de la pr\u00e1ctica";
      els.overText.textContent = "Serviste " + served + " plato" + (served === 1 ? "" : "s") + ". Puntos: " + score + ".";
    } else {
      els.overTitle.textContent = "Se acabaron los clientes";
      els.overText.textContent = "Serviste " + served + " plato" + (served === 1 ? "" : "s") + " y llegaste al nivel " + level + ". Puntos: " + score + ".";
    }

    els.overBest.textContent = newRecord
      ? "\u00a1Nuevo r\u00e9cord! " + recordText(best)
      : (best > 0 ? recordLabel() + ": " + recordText(best) : "Todav\u00eda no hay r\u00e9cord \u2014 \u00a1jug\u00e1 otra vez!");

    S.win();
    els.btnResult.classList.add("ck-hidden");
    var token = ++overlayToken;
    setTimeout(function () {
      if (over && token === overlayToken) els.overlayOver.classList.remove("ck-hidden");
    }, 1200);
  }

  function endMatch() {
    over = true;
    running = false;
    clearTimeout(spawnTimer);
    stopLoop();

    var bestShift = Math.max(p2Scores[0], p2Scores[1]);
    var newRecord = bestShift > best;
    if (newRecord) {
      best = bestShift;
      if (A.storage) A.storage.set(bestKey(), best);
    }

    var winner = p2Scores[0] === p2Scores[1] ? 0 : (p2Scores[0] > p2Scores[1] ? 1 : 2);

    els.overKicker.textContent = winner === 0 ? "Empate" : ("\u00a1Gana P" + winner + "!");
    els.overKicker.classList.toggle("is-win", winner !== 0);
    els.overKicker.classList.toggle("is-lose", false);
    els.overKicker.classList.toggle("is-push", winner === 0);
    els.overTitle.textContent = winner === 0 ? "Buen duelo" : "Tenemos ganador";
    els.overText.textContent = "P1: " + p2Scores[0] + " pts  \u00b7  P2: " + p2Scores[1] + " pts";
    els.overBest.textContent = newRecord
      ? "\u00a1Mejor tanda! " + best + " pts"
      : (best > 0 ? "Mejor tanda: " + best + " pts" : "Sin r\u00e9cord de tanda todav\u00eda.");

    S.win();
    els.btnResult.classList.add("ck-hidden");
    var token = ++overlayToken;
    setTimeout(function () {
      if (over && token === overlayToken) els.overlayOver.classList.remove("ck-hidden");
    }, 1200);
  }

  // ---------------------------- Shifts (2P) -----------------------
  function openShift(turn) {
    shiftPending = true;
    p2Turn = turn;
    running = false;
    paused = true;
    clearTimeout(spawnTimer);
    stopLoop();
    els.turnKicker.textContent = "Cambio de turno";
    els.turnTitle.textContent = "Turno de P" + turn;
    els.turnText.textContent = "P1 hizo " + p2Scores[0] + " puntos. Pas\u00e1 el dispositivo a P2 para su tanda de " + P2_SHIFT + " s.";
    els.overlayTurn.classList.remove("ck-hidden");
  }

  function beginShift(turn) {
    overlayToken++;
    p2Turn = turn;
    shiftPending = false;
    score = 0;
    level = 1;
    combo = 0;
    lives = DIFFS[diff].lives;
    served = 0;
    levelServed = 0;
    clock = P2_SHIFT;
    orders = [];
    selectedId = null;
    over = false;
    paused = false;
    running = true;
    syncHud();
    els.overlayTurn.classList.add("ck-hidden");
    els.overlayStart.classList.add("ck-hidden");
    els.overlayOver.classList.add("ck-hidden");
    els.overlayPause.classList.add("ck-hidden");
    els.btnResult.classList.add("ck-hidden");
    els.btnPause.textContent = "\u23f8 Pausa";
    renderOrders();
    renderTray();
    spawnOrder();
    startLoop();
  }

  // ----------------------------- Loop -----------------------------
  function startLoop() {
    stopLoop();
    tickTimer = setInterval(tick, 100);
  }
  function stopLoop() {
    if (tickTimer) { clearInterval(tickTimer); tickTimer = null; }
  }

  function newGame() {
    overlayToken++;
    clearTimeout(spawnTimer);
    stopLoop();
    loadBest();
    score = 0;
    level = 1;
    combo = 0;
    lives = DIFFS[diff].lives;
    served = 0;
    levelServed = 0;
    clock = MODES[mode].clock ? (mode === "p2" ? P2_SHIFT : DIFFS[diff].timedStart) : 0;
    p2Turn = 1;
    p2Scores = [0, 0];
    shiftPending = false;
    orders = [];
    selectedId = null;
    over = false;
    paused = false;
    running = true;
    syncHud();
    els.overlayStart.classList.add("ck-hidden");
    els.overlayOver.classList.add("ck-hidden");
    els.overlayPause.classList.add("ck-hidden");
    els.overlayTurn.classList.add("ck-hidden");
    els.btnResult.classList.add("ck-hidden");
    els.btnPause.textContent = "\u23f8 Pausa";
    renderOrders();
    renderTray();
    spawnOrder();
    startLoop();
  }

  // ---------------------------- Pause -----------------------------
  function pause() {
    if (!running || over || shiftPending) return;
    paused = true;
    els.btnPauseEnd.classList.toggle("ck-hidden", mode !== "zen");
    els.overlayPause.classList.remove("ck-hidden");
    els.btnPause.textContent = "\u25b6 Seguir";
  }
  function resume() {
    if (!running || over) return;
    paused = false;
    els.overlayPause.classList.add("ck-hidden");
    els.btnPause.textContent = "\u23f8 Pausa";
  }

  // ---------------------------- Pickers ---------------------------
  function refreshStartRecord() {
    loadBest();
    els.modeDesc.textContent = MODES[mode].desc;
    els.startRecord.textContent = "R\u00e9cord (" + MODES[mode].name + " \u00b7 " + DIFFS[diff].name + "): " +
      (best > 0 ? recordText(best) : "\u2014");
  }

  function syncPickBtns() {
    document.querySelectorAll(".ck-mode__btn").forEach(function (b) {
      b.classList.toggle("is-active", b.getAttribute("data-mode") === mode);
    });
    document.querySelectorAll(".ck-diff__btn").forEach(function (b) {
      b.classList.toggle("is-active", b.getAttribute("data-diff") === diff);
    });
    refreshStartRecord();
  }

  document.querySelectorAll(".ck-mode__btn").forEach(function (b) {
    b.addEventListener("click", function () {
      mode = b.getAttribute("data-mode");
      syncPickBtns();
      S.blip();
    });
  });
  document.querySelectorAll(".ck-diff__btn").forEach(function (b) {
    b.addEventListener("click", function () {
      diff = b.getAttribute("data-diff");
      syncPickBtns();
      S.blip();
    });
  });

  // ---------------------------- Controls --------------------------
  els.btnPlay.addEventListener("click", newGame);
  els.btnRetry.addEventListener("click", newGame);
  els.btnPauseNew.addEventListener("click", newGame);
  els.btnResume.addEventListener("click", resume);
  els.btnTurn.addEventListener("click", function () { beginShift(p2Turn); });

  els.btnPauseEnd.addEventListener("click", function () {
    els.overlayPause.classList.add("ck-hidden");
    endGame();
  });

  els.btnPause.addEventListener("click", function () {
    if (paused) resume(); else pause();
  });
  document.addEventListener("visibilitychange", function () { if (document.hidden) pause(); });

  // Cambiar modo: desde overlay-over
  els.btnModes.addEventListener("click", function () {
    els.overlayOver.classList.add("ck-hidden");
    els.btnResult.classList.add("ck-hidden");
    els.overlayStart.classList.remove("ck-hidden");
    S.blip();
  });
  // Cambiar modo: desde overlay-pause (abandona partida en pausa)
  els.btnModesPause.addEventListener("click", function () {
    els.overlayPause.classList.add("ck-hidden");
    paused = false;
    running = false;
    over = true;
    els.overlayStart.classList.remove("ck-hidden");
    S.blip();
  });

  els.btnView.addEventListener("click", function () {
    els.overlayOver.classList.add("ck-hidden");
    els.btnResult.classList.remove("ck-hidden");
  });
  els.btnResult.addEventListener("click", function () {
    els.overlayOver.classList.remove("ck-hidden");
    els.btnResult.classList.add("ck-hidden");
  });

  function syncMute() {
    els.btnMute.textContent = "Sonido: " + (typeof S.isMuted === "function" && S.isMuted() ? "OFF" : "ON");
  }
  els.btnMute.addEventListener("click", function () {
    if (typeof S.toggle === "function") S.toggle();
    syncMute();
  });

  document.addEventListener("keydown", function (e) {
    if (!running || paused || over) return;
    var n = parseInt(e.key, 10);
    if (n >= 1 && n <= INGS.length) {
      var btn = els.kb.children[n - 1];
      if (btn) {
        btn.classList.add("is-press");
        setTimeout(function () { btn.classList.remove("is-press"); }, 120);
      }
      onIngredient(INGS[n - 1].id);
    }
  });

  // ------------------------------ Init ----------------------------
  INGS.forEach(function (g, i) {
    var b = document.createElement("button");
    b.className = "ck-key";
    b.type = "button";
    b.innerHTML = '<span class="ck-key__emoji">' + g.emoji + '</span><span class="ck-key__name">' + g.name + "</span>";
    b.addEventListener("click", function () { onIngredient(g.id); });
    els.kb.appendChild(b);
  });

  syncMute();
  syncPickBtns();
  syncHud();
  renderOrders();
  renderTray();
})();
