/* =====================================================================
   COCINA — Gestión de pedidos.
   Tocá un pedido, después los ingredientes en el orden de la receta.
   3 vidas, combo, nivel cada 5 pedidos. Récord = puntos ("cocina_best").
   ===================================================================== */
(function () {
  "use strict";

  var A = window.Arcade || {};
  var S = A.sound || { blip: function () {}, coin: function () {}, hit: function () {}, power: function () {}, over: function () {}, win: function () {} };
  var vibrate = A.vibrate || function () {};
  var toast = A.toast || function () {};

  var BEST_KEY = "cocina_best";
  var MAX_ORDERS = 3;
  var MAX_LIVES = 3;
  var WRONG_PENALTY = 2000;
  var SERVE_PER_LEVEL = 5;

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
    level: document.getElementById("hud-level"),
    combo: document.getElementById("hud-combo"),
    statCombo: document.getElementById("stat-combo"),
    lives: document.getElementById("hud-lives"),
    orders: document.getElementById("orders"),
    traySlots: document.getElementById("tray-slots"),
    kb: document.getElementById("kb"),
    btnPause: document.getElementById("btn-pause"),
    btnMute: document.getElementById("btn-mute"),
    overlayStart: document.getElementById("overlay-start"),
    overlayOver: document.getElementById("overlay-over"),
    overlayPause: document.getElementById("overlay-pause"),
    overKicker: document.getElementById("over-kicker"),
    overTitle: document.getElementById("over-title"),
    overText: document.getElementById("over-text"),
    overBest: document.getElementById("over-best"),
    btnPlay: document.getElementById("btn-play"),
    btnRetry: document.getElementById("btn-retry"),
    btnView: document.getElementById("btn-view"),
    btnResult: document.getElementById("btn-result"),
    btnResume: document.getElementById("btn-resume"),
    btnPauseNew: document.getElementById("btn-pause-new")
  };
  if (!els.orders) return;

  var score = 0;
  var level = 1;
  var combo = 0;
  var lives = MAX_LIVES;
  var served = 0;
  var best = A.storage ? A.storage.getNum(BEST_KEY, 0) : 0;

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

  // ---------------------------- Config ----------------------------
  function cfg() {
    return {
      recipeLen: Math.min(2 + Math.floor((level - 1) / 2), 6),
      orderTime: Math.max(5000, 9000 + Math.min(2 + Math.floor((level - 1) / 2), 6) * 1200 - (level - 1) * 500),
      spawnEvery: Math.max(1800, 4200 - (level - 1) * 250)
    };
  }

  // ----------------------------- HUD ------------------------------
  function syncHud() {
    els.score.textContent = String(score);
    els.level.textContent = String(level);
    els.combo.textContent = "x" + combo;
    var html = "";
    for (var i = 0; i < MAX_LIVES; i++) {
      html += '<span class="' + (i < lives ? "" : "is-lost") + '">\u2764</span>';
    }
    els.lives.innerHTML = html;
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
      o.time = Math.max(0, o.time - WRONG_PENALTY);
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
    if (served % SERVE_PER_LEVEL === 0) {
      level++;
      S.power();
      toast("\u00a1Nivel " + level + "!");
    }
    syncHud();
    removeOrder(o.id, "is-served");
    setTimeout(function () { renderOrders(); renderTray(); }, 360);
  }

  function expire(o) {
    lives--;
    combo = 0;
    S.over();
    vibrate(80);
    syncHud();
    removeOrder(o.id, "is-expired");
    toast("\u00a1Se enoj\u00f3 un cliente! -1 vida");
    setTimeout(function () { renderOrders(); renderTray(); }, 360);
    if (lives <= 0) endGame();
  }

  function tick() {
    if (!running || paused || over) return;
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
  }

  // ---------------------------- Endgame ---------------------------
  function endGame() {
    over = true;
    running = false;
    clearTimeout(spawnTimer);
    var newRecord = false;
    if (score > best) {
      best = score;
      newRecord = true;
      if (A.storage) A.storage.set(BEST_KEY, best);
    }
    els.overKicker.textContent = "Fin del turno";
    els.overTitle.textContent = "Se acabaron los clientes";
    els.overText.textContent = "Serviste " + served + " plato" + (served === 1 ? "" : "s") + " y llegaste al nivel " + level + ". Puntos: " + score + ".";
    els.overBest.textContent = newRecord ? "\u00a1Nuevo r\u00e9cord! " + best + " pts" : (best > 0 ? "R\u00e9cord: " + best + " pts" : "Todav\u00eda no hay r\u00e9cord \u2014 \u00a1jug\u00e1 otra vez!");
    S.win();
    els.btnResult.classList.add("ck-hidden");
    var token = ++overlayToken;
    setTimeout(function () {
      if (over && token === overlayToken) els.overlayOver.classList.remove("ck-hidden");
    }, 1200);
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
    score = 0;
    level = 1;
    combo = 0;
    lives = MAX_LIVES;
    served = 0;
    orders = [];
    selectedId = null;
    over = false;
    paused = false;
    running = true;
    syncHud();
    els.overlayStart.classList.add("ck-hidden");
    els.overlayOver.classList.add("ck-hidden");
    els.overlayPause.classList.add("ck-hidden");
    els.btnResult.classList.add("ck-hidden");
    els.btnPause.textContent = "⏸ Pausa";
    renderOrders();
    renderTray();
    spawnOrder();
    startLoop();
  }

  // ---------------------------- Pause -----------------------------
  function pause() {
    if (!running || over) return;
    paused = true;
    els.overlayPause.classList.remove("ck-hidden");
    els.btnPause.textContent = "▶ Seguir";
  }
  function resume() {
    if (!running || over) return;
    paused = false;
    els.overlayPause.classList.add("ck-hidden");
    els.btnPause.textContent = "⏸ Pausa";
  }

  // ---------------------------- Controls --------------------------
  els.btnPlay.addEventListener("click", newGame);
  els.btnRetry.addEventListener("click", newGame);
  els.btnPauseNew.addEventListener("click", newGame);
  els.btnResume.addEventListener("click", resume);

  els.btnPause.addEventListener("click", function () {
    if (paused) resume(); else pause();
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
  syncHud();
  renderOrders();
  renderTray();
})();
