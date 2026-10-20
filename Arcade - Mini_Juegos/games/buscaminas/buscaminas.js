/* =====================================================================
   BUSCAMINAS — dificultades + modos.
   Dificultades: Fácil 9×9/10 · Medio 16×16/40 · Difícil 16×30/99.
   Modos: Clásico · Sin banderas · Zen (sin presión) · Contrarreloj.
   Récord = mejor tiempo por dificultad (Clásico/Sin banderas/Contrarreloj).
   Usa Arcade.storage (récord) y Arcade.sound (efectos).
   ===================================================================== */
(function () {
  "use strict";

  var Arcade = window.Arcade || {};
  var sound = Arcade.sound || {};

  var DIFFS = {
    easy:   { cols: 9,  rows: 9,  mines: 10, name: "Fácil",   limit: 90,  stage: "" },
    normal: { cols: 16, rows: 16, mines: 40, name: "Medio",   limit: 300, stage: "min(96vw, 620px)" },
    hard:   { cols: 30, rows: 16, mines: 99, name: "Difícil", limit: 600, stage: "min(96vw, 1020px)" }
  };
  var MODES = {
    clasico:      { name: "Clásico",      flags: true,  noTimer: false, noLose: false, countdown: false, record: true,
                    desc: "Descubrí todas las casillas sin pisar una mina. Marcá las minas con banderas. Se guarda tu mejor tiempo." },
    sinBanderas:  { name: "Sin banderas", flags: false, noTimer: false, noLose: false, countdown: false, record: true,
                    desc: "Como el Clásico, pero sin banderas: resolvé todo con lógica pura. Se guarda tu mejor tiempo." },
    zen:          { name: "Zen",          flags: true,  noTimer: true,  noLose: true,  countdown: false, record: false, pauseable: true,
                    desc: "Sin presión: no hay reloj y las minas no te eliminan. Podés pausar y cambiar de modo o nivel en pleno juego." },
    contrarreloj: { name: "Contrarreloj", flags: true,  noTimer: false, noLose: false, countdown: true,  record: true,
                    desc: "Tenés tiempo limitado según el nivel (1:30 / 5:00 / 10:00) para despejar todo el campo." }
  };

  var els = {
    stage: document.querySelector(".bm-stage"),
    board: document.getElementById("board"),
    mines: document.getElementById("hud-mines"),
    time: document.getElementById("hud-time"),
    best: document.getElementById("hud-best"),
    hudMode: document.getElementById("hud-mode"),
    btnFlag: document.getElementById("btn-flag"),
    btnNew: document.getElementById("btn-new"),
    btnPause: document.getElementById("btn-pause"),
    btnMute: document.getElementById("btn-mute"),
    overlayStart: document.getElementById("overlay-start"),
    overlayOver: document.getElementById("overlay-over"),
    overlayPause: document.getElementById("overlay-pause"),
    btnPlay: document.getElementById("btn-play"),
    btnRetry: document.getElementById("btn-retry"),
    btnResume: document.getElementById("btn-resume"),
    btnPauseNew: document.getElementById("btn-pause-new"),
    overKicker: document.getElementById("over-kicker"),
    overTitle: document.getElementById("over-title"),
    overText: document.getElementById("over-text"),
    overBest: document.getElementById("over-best")
  };
  if (!els.board) return;

  var modeDescs = Array.prototype.slice.call(document.querySelectorAll(".bm-mode-desc"));

  var diff = "easy", mode = "clasico";
  var COLS = 9, ROWS = 9, MINES = 10;

  var board = [];
  var cellEls = [];
  var started = false;
  var over = false;
  var paused = false;
  var flagMode = false;
  var flags = 0;
  var revealedCount = 0;
  var startTime = 0;
  var tickId = null;
  var best = 0;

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

  function bestKey(m, d) { return "buscaminas_best_" + m + "_" + d; }

  function loadBest() {
    var newKey = bestKey(mode, diff);
    var oldKey = diff === "easy" ? "buscaminas_best" : "buscaminas_best_" + diff;
    var oldBest = Arcade.storage ? Arcade.storage.getNum(oldKey, 0) : 0;
    best = Arcade.storage ? Arcade.storage.getNum(newKey, oldBest) : 0;
    if (oldBest && !Arcade.storage.getNum(newKey, 0)) Arcade.storage.set(newKey, oldBest);
  }

  function fmtBest() {
    if (!MODES[mode].record) return "—";
    return best > 0 ? best + "s" : "—";
  }

  function fmtTime(sec) { return sec + "s"; }

  function fmtClock(sec) {
    var s = Math.max(0, Math.ceil(sec));
    var m = Math.floor(s / 60);
    var r = s % 60;
    return m + ":" + (r < 10 ? "0" : "") + r;
  }

  function updateHud() {
    els.mines.textContent = String(Math.max(0, MINES - flags));
    els.best.textContent = fmtBest();
    if (els.hudMode) els.hudMode.textContent = DIFFS[diff].name + " · " + MODES[mode].name;
  }

  function startTimer() {
    started = true;
    startTime = Date.now();
    if (tickId) { clearInterval(tickId); tickId = null; }
    if (MODES[mode].noTimer) { els.time.textContent = "—"; return; }
    els.time.textContent = MODES[mode].countdown ? fmtClock(DIFFS[diff].limit) : "0s";
    tickId = setInterval(tick, 200);
  }

  function stopTimer() { if (tickId) { clearInterval(tickId); tickId = null; } }

  function elapsedSeconds() {
    return Math.max(1, Math.round((Date.now() - startTime) / 1000));
  }

  function tick() {
    if (!started || over) return;
    var elapsed = (Date.now() - startTime) / 1000;
    if (MODES[mode].countdown) {
      var remain = DIFFS[diff].limit - elapsed;
      els.time.textContent = fmtClock(remain);
      if (remain <= 0) timeUp();
    } else {
      els.time.textContent = fmtTime(Math.floor(elapsed));
    }
  }

  // ------------------------------ Setup ------------------------------
  function applyConfig() {
    var d = DIFFS[diff];
    COLS = d.cols; ROWS = d.rows; MINES = d.mines;
    if (els.stage) els.stage.style.width = d.stage || "";
    els.board.style.setProperty("--cols", String(COLS));
  }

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
    for (var k = 0; k < MINES && k < pool.length; k++) {
      var j = k + Math.floor(Math.random() * (pool.length - k));
      var t = pool[k]; pool[k] = pool[j]; pool[j] = t;
      board[pool[k]].mine = true;
    }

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
    els.time.textContent = MODES[mode].noTimer ? "—" : (MODES[mode].countdown ? fmtClock(DIFFS[diff].limit) : "0s");
    loadBest();
    updateHud();
    syncControls();
    buildDom();
  }

  function startGame() {
    applyConfig();
    resetGame();
    paused = false;
    els.overlayStart.classList.add("bm-overlay--hidden");
    els.overlayOver.classList.add("bm-overlay--hidden");
    els.overlayPause.classList.add("bm-overlay--hidden");
  }

  function pause() {
    if (over || paused) return;
    if (!MODES[mode].pauseable) return;
    paused = true;
    els.overlayPause.classList.remove("bm-overlay--hidden");
  }

  function resume() {
    paused = false;
    els.overlayPause.classList.add("bm-overlay--hidden");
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

    if (cell.mine) {
      if (MODES[mode].noLose) {
        cell.revealed = true;
        paintMine(idx(r, c), false);
        if (typeof sound.tick === "function") sound.tick();
        return;
      }
      lose(idx(r, c));
      return;
    }

    if (typeof sound.blip === "function") sound.blip();
    floodReveal(r, c);
    checkWin();
  }

  function toggleFlag(r, c) {
    if (over || !MODES[mode].flags) return;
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
    if (!MODES[mode].noTimer) els.time.textContent = fmtTime(secs);
    var rec = false;
    if (MODES[mode].record) {
      var key = bestKey(mode, diff);
      var b = Arcade.storage ? Arcade.storage.getNum(key, 0) : 0;
      rec = b === 0 || secs < b;
      if (rec) { b = secs; if (Arcade.storage) Arcade.storage.set(key, b); }
      best = b;
    }
    updateHud();

    els.overKicker.className = "bm-overlay__kicker is-win";
    els.overKicker.textContent = "¡Ganaste!";
    els.overTitle.textContent = "¡Campo despejado!";
    els.overText.innerHTML = MODES[mode].noTimer
      ? ("Modo " + MODES[mode].name + " · " + DIFFS[diff].name)
      : ("Tiempo: <strong>" + secs + "s</strong> · " + DIFFS[diff].name);
    els.overBest.textContent = MODES[mode].record
      ? (rec ? "¡Nuevo récord!" : (best > 0 ? ("Récord: " + best + "s") : ""))
      : "";
    els.overlayOver.classList.remove("bm-overlay--hidden");
    if (typeof sound.win === "function") sound.win();
    if (Arcade.vibrate) Arcade.vibrate(40);
  }

  function timeUp() {
    if (over) return;
    over = true;
    stopTimer();
    els.time.textContent = "0:00";
    for (var i = 0; i < board.length; i++) {
      if (board[i].mine && !board[i].revealed) paintMine(i, false);
    }
    els.overKicker.className = "bm-overlay__kicker is-lose";
    els.overKicker.textContent = "¡Se acabó!";
    els.overTitle.textContent = "Tiempo agotado";
    els.overText.textContent = "No llegaste a despejar el campo a tiempo.";
    els.overBest.textContent = best > 0 ? ("Récord: " + best + "s") : "";
    els.overlayOver.classList.remove("bm-overlay--hidden");
    if (typeof sound.over === "function") sound.over();
    if (Arcade.vibrate) Arcade.vibrate(80);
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
    els.overBest.textContent = MODES[mode].record && best > 0 ? ("Récord: " + best + "s") : "";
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
    if (paused) return;
    var i = indexFromEvent(e);
    if (i < 0) return;
    var r = Math.floor(i / COLS), c = i % COLS;
    if (flagMode && MODES[mode].flags) toggleFlag(r, c);
    else reveal(r, c);
  });

  els.board.addEventListener("contextmenu", function (e) {
    if (paused) return;
    var i = indexFromEvent(e);
    if (i < 0) return;
    e.preventDefault();
    if (over || !MODES[mode].flags) return;
    var r = Math.floor(i / COLS), c = i % COLS;
    if (board[i].revealed) return;
    toggleFlag(r, c);
  });

  function syncFlagBtn() {
    els.btnFlag.textContent = "🚩 Bandera: " + (flagMode ? "ON" : "OFF");
    els.btnFlag.classList.toggle("is-on", flagMode);
    els.btnFlag.setAttribute("aria-pressed", flagMode ? "true" : "false");
  }

  function syncControls() {
    var m = MODES[mode];
    els.btnFlag.style.display = m.flags ? "" : "none";
    els.btnPause.style.display = m.pauseable ? "" : "none";
    if (!m.flags) flagMode = false;
    if (!m.pauseable && paused) resume();
    modeDescs.forEach(function (el) { el.textContent = m.desc; });
    syncFlagBtn();
    syncModeBtns();
    syncDiffBtns();
  }

  els.btnFlag.addEventListener("click", function () {
    flagMode = !flagMode;
    syncFlagBtn();
  });

  // ------------------------------ Selectores ------------------------------
  var modeBtns = Array.prototype.slice.call(document.querySelectorAll(".bm-mode__btn"));
  var diffBtns = Array.prototype.slice.call(document.querySelectorAll(".bm-diff__btn"));

  function syncModeBtns() {
    modeBtns.forEach(function (b) { b.classList.toggle("is-active", b.getAttribute("data-mode") === mode); });
  }
  function syncDiffBtns() {
    diffBtns.forEach(function (b) { b.classList.toggle("is-active", b.getAttribute("data-diff") === diff); });
  }

  modeBtns.forEach(function (b) {
    b.addEventListener("click", function () {
      mode = b.getAttribute("data-mode");
      applyConfig();
      resetGame();
    });
  });
  diffBtns.forEach(function (b) {
    b.addEventListener("click", function () {
      diff = b.getAttribute("data-diff");
      applyConfig();
      resetGame();
    });
  });

  // Event handlers
  els.btnNew.addEventListener("click", startGame);
  els.btnPlay.addEventListener("click", startGame);
  els.btnRetry.addEventListener("click", startGame);

  els.btnPause.addEventListener("click", pause);
  els.btnResume.addEventListener("click", resume);
  els.btnPauseNew.addEventListener("click", function () {
    applyConfig();
    resetGame();
    resume();
  });

  document.addEventListener("visibilitychange", function () {
    if (document.hidden && !over && !paused && MODES[mode].pauseable) pause();
  });

  function syncMute() {
    els.btnMute.textContent = "Sonido: " + (typeof sound.isMuted === "function" && sound.isMuted() ? "OFF" : "ON");
  }
  els.btnMute.addEventListener("click", function () {
    if (typeof sound.toggle === "function") sound.toggle();
    syncMute();
  });

  // ------------------------------- Init ------------------------------
  syncMute();
  applyConfig();
  resetGame();
  els.overlayStart.classList.remove("bm-overlay--hidden");
  els.overlayOver.classList.add("bm-overlay--hidden");
})();
