/* =====================================================================
   BUSCAMINAS — 9×9 con 10 minas. Récord = mejor tiempo (segundos).
   Usa Arcade.storage (récord) y Arcade.sound (efectos).
   ===================================================================== */
(function () {
  "use strict";

  var Arcade = window.Arcade || {};
  var sound = Arcade.sound || {};

  var BEST_KEY = "buscaminas_best";
  var COLS = 9, ROWS = 9, MINES = 10;

  var els = {
    board: document.getElementById("board"),
    mines: document.getElementById("hud-mines"),
    time: document.getElementById("hud-time"),
    best: document.getElementById("hud-best"),
    btnFlag: document.getElementById("btn-flag"),
    btnNew: document.getElementById("btn-new"),
    btnMute: document.getElementById("btn-mute"),
    overlayStart: document.getElementById("overlay-start"),
    overlayOver: document.getElementById("overlay-over"),
    btnPlay: document.getElementById("btn-play"),
    btnRetry: document.getElementById("btn-retry"),
    overKicker: document.getElementById("over-kicker"),
    overTitle: document.getElementById("over-title"),
    overText: document.getElementById("over-text"),
    overBest: document.getElementById("over-best")
  };
  if (!els.board) return;

  var board = [];
  var cellEls = [];
  var started = false;
  var over = false;
  var flagMode = false;
  var flags = 0;
  var revealedCount = 0;
  var startTime = 0;
  var tickId = null;
  var newRecord = false;
  var best = Arcade.storage ? Arcade.storage.getNum(BEST_KEY, 0) : 0;

  function idx(r, c) { return r * COLS + c; }

  function neighbors(r, c) {
    var out = [];
    for (var dr = -1; dr <= 1; dr++) {
      for (var dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        var nr = r + dr, nc = c + dc;
        if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) out.push([nr, nc]);
      }
    }
    return out;
  }

  function fmtBest() { return best > 0 ? best + "s" : "—"; }

  function updateHud() {
    els.mines.textContent = Math.max(0, MINES - flags);
    els.best.textContent = fmtBest();
  }

  function fmtTime(sec) { return sec + "s"; }

  function startTimer() {
    started = true;
    startTime = Date.now();
    tickId = setInterval(function () {
      var s = Math.floor((Date.now() - startTime) / 1000);
      els.time.textContent = fmtTime(s);
    }, 250);
  }

  function stopTimer() {
    if (tickId) { clearInterval(tickId); tickId = null; }
  }

  function elapsedSeconds() {
    return Math.max(1, Math.round((Date.now() - startTime) / 1000));
  }

  // ------------------------------ Setup ------------------------------
  function buildDom() {
    els.board.innerHTML = "";
    cellEls = [];
    for (var r = 0; r < ROWS; r++) {
      for (var c = 0; c < COLS; c++) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "bm-cell";
        b.setAttribute("role", "gridcell");
        b.setAttribute("data-i", String(idx(r, c)));
        els.board.appendChild(b);
        cellEls.push(b);
      }
    }
  }

  function placeMines(sr, sc) {
    var forbidden = {};
    forbidden[idx(sr, sc)] = true;
    neighbors(sr, sc).forEach(function (nb) { forbidden[idx(nb[0], nb[1])] = true; });

    var pool = [];
    for (var i = 0; i < ROWS * COLS; i++) {
      if (!forbidden[i]) pool.push(i);
    }
    // Fisher-Yates parcial: elegimos MINES al azar
    for (var k = 0; k < MINES && k < pool.length; k++) {
      var j = k + Math.floor(Math.random() * (pool.length - k));
      var t = pool[k]; pool[k] = pool[j]; pool[j] = t;
      board[pool[k]].mine = true;
    }

    // Calcular adyacentes
    for (var r = 0; r < ROWS; r++) {
      for (var c = 0; c < COLS; c++) {
        if (board[idx(r, c)].mine) continue;
        var count = 0;
        neighbors(r, c).forEach(function (nb) { if (board[idx(nb[0], nb[1])].mine) count++; });
        board[idx(r, c)].adj = count;
      }
    }
  }

  function resetGame() {
    stopTimer();
    board = [];
    for (var i = 0; i < ROWS * COLS; i++) {
      board.push({ mine: false, revealed: false, flagged: false, adj: 0 });
    }
    started = false;
    over = false;
    flagMode = false;
    flags = 0;
    revealedCount = 0;
    newRecord = false;
    els.time.textContent = "0s";
    if (Arcade.storage) best = Arcade.storage.getNum(BEST_KEY, 0);
    updateHud();
    syncFlagBtn();
    buildDom();
  }

  function startGame() {
    resetGame();
    els.overlayStart.classList.add("bm-overlay--hidden");
    els.overlayOver.classList.add("bm-overlay--hidden");
  }

  // ------------------------------ Paint ------------------------------
  function paintOpen(i) {
    var cell = board[i];
    var el = cellEls[i];
    el.classList.add("is-open");
    el.classList.remove("is-flag");
    if (cell.adj > 0) {
      el.textContent = cell.adj;
      el.classList.add("n" + cell.adj);
    } else {
      el.textContent = "";
    }
  }

  function paintFlag(i) {
    var cell = board[i];
    var el = cellEls[i];
    el.textContent = cell.flagged ? "🚩" : "";
    el.classList.toggle("is-flag", cell.flagged);
  }

  function paintMine(i, exploded) {
    var el = cellEls[i];
    el.classList.add("is-open", "is-mine");
    if (exploded) el.classList.add("is-boom");
    el.textContent = "💣";
  }

  // ------------------------------ Logic ------------------------------
  function floodReveal(r, c) {
    var stack = [[r, c]];
    while (stack.length) {
      var cur = stack.pop();
      var i = idx(cur[0], cur[1]);
      var cell = board[i];
      if (cell.revealed || cell.flagged || cell.mine) continue;
      cell.revealed = true;
      revealedCount++;
      paintOpen(i);
      if (cell.adj === 0) {
        neighbors(cur[0], cur[1]).forEach(function (nb) {
          var j = idx(nb[0], nb[1]);
          var n = board[j];
          if (!n.revealed && !n.flagged && !n.mine) stack.push(nb);
        });
      }
    }
  }

  function reveal(r, c) {
    if (over) return;
    var cell = board[idx(r, c)];
    if (cell.revealed || cell.flagged) return;

    if (!started) { placeMines(r, c); startTimer(); }

    if (cell.mine) { lose(idx(r, c)); return; }

    if (typeof sound.blip === "function") sound.blip();
    floodReveal(r, c);
    checkWin();
  }

  function toggleFlag(r, c) {
    if (over) return;
    var cell = board[idx(r, c)];
    if (cell.revealed) return;
    cell.flagged = !cell.flagged;
    flags += cell.flagged ? 1 : -1;
    paintFlag(idx(r, c));
    if (typeof sound.tick === "function") sound.tick();
    updateHud();
  }

  function checkWin() {
    if (revealedCount === ROWS * COLS - MINES) win();
  }

  function win() {
    over = true;
    stopTimer();
    var secs = elapsedSeconds();
    els.time.textContent = fmtTime(secs);
    newRecord = best === 0 || secs < best;
    if (newRecord) {
      best = secs;
      if (Arcade.storage) Arcade.storage.set(BEST_KEY, best);
    }
    updateHud();

    els.overKicker.className = "bm-overlay__kicker is-win";
    els.overKicker.textContent = "¡Ganaste!";
    els.overTitle.textContent = "¡Campo despejado!";
    els.overText.innerHTML = "Tiempo: <strong>" + secs + "s</strong>";
    els.overBest.textContent = newRecord ? "¡Nuevo récord!" : ("Récord: " + best + "s");
    els.overlayOver.classList.remove("bm-overlay--hidden");
    if (typeof sound.win === "function") sound.win();
    if (Arcade.vibrate) Arcade.vibrate(40);
  }

  function lose(explodedIndex) {
    over = true;
    stopTimer();
    for (var i = 0; i < board.length; i++) {
      if (board[i].mine) paintMine(i, i === explodedIndex);
    }
    els.overKicker.className = "bm-overlay__kicker is-lose";
    els.overKicker.textContent = "¡Boom!";
    els.overTitle.textContent = "Pisaste una mina";
    els.overText.textContent = "Probá de nuevo y cuidá los números.";
    els.overBest.textContent = best > 0 ? ("Récord: " + best + "s") : "";
    els.overlayOver.classList.remove("bm-overlay--hidden");
    if (typeof sound.over === "function") sound.over();
    if (Arcade.vibrate) Arcade.vibrate(80);
  }

  // ------------------------------ Input ------------------------------
  function indexFromEvent(e) {
    var el = e.target.closest ? e.target.closest(".bm-cell") : null;
    if (!el) return -1;
    return parseInt(el.getAttribute("data-i"), 10);
  }

  els.board.addEventListener("click", function (e) {
    var i = indexFromEvent(e);
    if (i < 0) return;
    var r = Math.floor(i / COLS), c = i % COLS;
    if (flagMode) toggleFlag(r, c);
    else reveal(r, c);
  });

  els.board.addEventListener("contextmenu", function (e) {
    var i = indexFromEvent(e);
    if (i < 0) return;
    e.preventDefault();
    if (over) return;
    var r = Math.floor(i / COLS), c = i % COLS;
    if (board[i].revealed) return;
    toggleFlag(r, c);
  });

  function syncFlagBtn() {
    els.btnFlag.textContent = "🚩 Bandera: " + (flagMode ? "ON" : "OFF");
    els.btnFlag.classList.toggle("is-on", flagMode);
    els.btnFlag.setAttribute("aria-pressed", flagMode ? "true" : "false");
  }

  els.btnFlag.addEventListener("click", function () {
    flagMode = !flagMode;
    syncFlagBtn();
  });

  // Event handlers
  els.btnNew.addEventListener("click", startGame);
  els.btnPlay.addEventListener("click", startGame);
  els.btnRetry.addEventListener("click", startGame);

  function syncMute() {
    els.btnMute.textContent = "Sonido: " + (typeof sound.isMuted === "function" && sound.isMuted() ? "OFF" : "ON");
  }
  els.btnMute.addEventListener("click", function () {
    if (typeof sound.toggle === "function") sound.toggle();
    syncMute();
  });

  // ------------------------------- Init ------------------------------
  syncMute();
  resetGame();
  els.overlayStart.classList.remove("bm-overlay--hidden");
  els.overlayOver.classList.add("bm-overlay--hidden");
})();