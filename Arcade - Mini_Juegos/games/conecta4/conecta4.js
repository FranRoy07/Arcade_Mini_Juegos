/* =====================================================================
   CONECTA 4 — 7×6. vs CPU o 2 Jugadores local.
   Récord = victorias contra la CPU (clave "conecta4_wins").
   ===================================================================== */
(function () {
  "use strict";

  var A = window.Arcade || {};
  var S = A.sound || { blip: function () {}, coin: function () {}, hit: function () {}, win: function () {}, over: function () {} };
  var vibrate = A.vibrate || function () {};

  var ROWS = 6, COLS = 7;
  var HUMAN = 1, CPU = 2;
  var WINS_KEY = "conecta4_wins";
  function winsKey() { return "conecta4_wins_" + diff; }
  var DIFFS = { easy: { depth: 2, miss: 0.35 }, normal: { depth: 4, miss: 0.08 }, hard: { depth: 6, miss: 0 } };

  var els = {
    board: document.getElementById("board"),
    turn: document.getElementById("hud-turn"),
    wins: document.getElementById("hud-wins"),
    btnNew: document.getElementById("btn-new"),
    btnPause: document.getElementById("btn-pause"),
    btnMute: document.getElementById("btn-mute"),
    overlayStart: document.getElementById("overlay-start"),
    overlayOver: document.getElementById("overlay-over"),
    overlayPause: document.getElementById("overlay-pause"),
    startWins: document.getElementById("start-wins"),
    overKicker: document.getElementById("over-kicker"),
    overTitle: document.getElementById("over-title"),
    overText: document.getElementById("over-text"),
    btnPlay: document.getElementById("btn-play"),
    btnRetry: document.getElementById("btn-retry"),
    btnView: document.getElementById("btn-view"),
    btnResult: document.getElementById("btn-result"),
    btnResume: document.getElementById("btn-resume"),
    btnPauseNew: document.getElementById("btn-pause-new"),
    diffRow: document.getElementById("diff-row"),
    modeBtns: Array.prototype.slice.call(document.querySelectorAll(".c4-mode__btn")),
    diffBtns: Array.prototype.slice.call(document.querySelectorAll(".c4-diff__btn"))
  };
  if (!els.board) return;

  var board = [];
  var heights = [];
  var slots = [];
  var turn = HUMAN;
  var over = false;
  var busy = false;
  var paused = false;
  var diff = "normal";
  var mode = "cpu";
  var overlayToken = 0;
  var oldWins = A.storage ? A.storage.getNum(WINS_KEY, 0) : 0;
  var wins = A.storage ? A.storage.getNum(winsKey(), oldWins) : 0;
  if (oldWins && !A.storage.getNum(winsKey(), 0)) A.storage.set(winsKey(), oldWins);

  function inb(r, c) { return r >= 0 && r < ROWS && c >= 0 && c < COLS; }

  function resetState() {
    board = [];
    heights = [];
    for (var r = 0; r < ROWS; r++) board.push(new Array(COLS).fill(0));
    for (var c = 0; c < COLS; c++) heights.push(0);
    turn = HUMAN;
    over = false;
    busy = false;
  }

  function buildDom() {
    els.board.innerHTML = "";
    slots = [];
    for (var r = 0; r < ROWS; r++) slots.push(new Array(COLS));
    for (var vr = 0; vr < ROWS; vr++) {
      var r = ROWS - 1 - vr;
      for (var c = 0; c < COLS; c++) {
        var s = document.createElement("div");
        s.className = "c4-slot";
        s.setAttribute("role", "gridcell");
        s.setAttribute("data-c", String(c));
        s.setAttribute("data-r", String(r));
        els.board.appendChild(s);
        slots[r][c] = s;
      }
    }
  }

  function validCols() {
    var out = [];
    for (var c = 0; c < COLS; c++) if (heights[c] < ROWS) out.push(c);
    return out;
  }

  function isFull() { return heights.every(function (h) { return h >= ROWS; }); }

  function winFrom(r, c, p) {
    var dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
    for (var d = 0; d < 4; d++) {
      var dr = dirs[d][0], dc = dirs[d][1];
      var cells = [[r, c]];
      for (var s = 1; s < 4; s++) {
        var nr = r + dr * s, nc = c + dc * s;
        if (!inb(nr, nc) || board[nr][nc] !== p) break;
        cells.push([nr, nc]);
      }
      for (var s2 = 1; s2 < 4; s2++) {
        var nr2 = r - dr * s2, nc2 = c - dc * s2;
        if (!inb(nr2, nc2) || board[nr2][nc2] !== p) break;
        cells.unshift([nr2, nc2]);
      }
      if (cells.length >= 4) return cells.slice(0, 4);
    }
    return null;
  }

  // ------------------------------ IA ------------------------------
  function scoreWindow(vals) {
    var cpu = 0, hum = 0, i;
    for (i = 0; i < 4; i++) {
      if (vals[i] === CPU) cpu++;
      else if (vals[i] === HUMAN) hum++;
    }
    if (cpu > 0 && hum > 0) return 0;
    if (cpu === 3) return 60;
    if (cpu === 2) return 12;
    if (cpu === 1) return 1;
    if (hum === 3) return -70;
    if (hum === 2) return -14;
    if (hum === 1) return -1;
    return 0;
  }

  function evaluate() {
    var total = 0, r, c;
    for (r = 0; r < ROWS; r++)
      for (c = 0; c < COLS - 3; c++)
        total += scoreWindow([board[r][c], board[r][c + 1], board[r][c + 2], board[r][c + 3]]);
    for (c = 0; c < COLS; c++)
      for (r = 0; r < ROWS - 3; r++)
        total += scoreWindow([board[r][c], board[r + 1][c], board[r + 2][c], board[r + 3][c]]);
    for (r = 0; r < ROWS - 3; r++)
      for (c = 0; c < COLS - 3; c++)
        total += scoreWindow([board[r][c], board[r + 1][c + 1], board[r + 2][c + 2], board[r + 3][c + 3]]);
    for (r = 0; r < ROWS - 3; r++)
      for (c = 3; c < COLS; c++)
        total += scoreWindow([board[r][c], board[r + 1][c - 1], board[r + 2][c - 2], board[r + 3][c - 3]]);
    for (r = 0; r < ROWS; r++) {
      if (board[r][3] === CPU) total += 6;
      else if (board[r][3] === HUMAN) total -= 6;
    }
    return total;
  }

  function minimax(depth, alpha, beta, maximizing) {
    if (isFull()) return 0;
    if (depth === 0) return evaluate();
    var cols = validCols();
    if (maximizing) {
      var best = -Infinity;
      for (var i = 0; i < cols.length; i++) {
        var c = cols[i], r = heights[c];
        board[r][c] = CPU; heights[c]++;
        var sc = winFrom(r, c, CPU) ? (100000 + depth * 1000) : minimax(depth - 1, alpha, beta, false);
        board[r][c] = 0; heights[c]--;
        if (sc > best) best = sc;
        if (best > alpha) alpha = best;
        if (beta <= alpha) break;
      }
      return best;
    }
    var worst = Infinity;
    for (var j = 0; j < cols.length; j++) {
      var c2 = cols[j], r2 = heights[c2];
      board[r2][c2] = HUMAN; heights[c2]++;
      var sc2 = winFrom(r2, c2, HUMAN) ? (-100000 - depth * 1000) : minimax(depth - 1, alpha, beta, true);
      board[r2][c2] = 0; heights[c2]--;
      if (sc2 < worst) worst = sc2;
      if (worst < beta) beta = worst;
      if (beta <= alpha) break;
    }
    return worst;
  }

  function chooseMove() {
    var cols = validCols();
    if (!cols.length) return -1;
    var cfg = DIFFS[diff] || DIFFS.normal;
    if (Math.random() < cfg.miss) {
      var pref = [3, 2, 4, 1, 5, 0, 6].filter(function (c) { return cols.indexOf(c) >= 0; });
      return pref[0];
    }
    var best = -Infinity, bestCols = [];
    for (var i = 0; i < cols.length; i++) {
      var c = cols[i], r = heights[c];
      board[r][c] = CPU; heights[c]++;
      var sc = winFrom(r, c, CPU) ? (100000) : minimax(cfg.depth - 1, -Infinity, Infinity, false);
      board[r][c] = 0; heights[c]--;
      if (sc > best) { best = sc; bestCols = [c]; }
      else if (sc === best) bestCols.push(c);
    }
    return bestCols[Math.floor(Math.random() * bestCols.length)];
  }

  // ------------------------------ Juego ------------------------------
  function paintDisc(r, c, p) {
    var slot = slots[r][c];
    var d = document.createElement("div");
    d.className = "c4-disc c4-disc--p" + (p === CPU ? "2" : "1") + " is-drop";
    d.style.setProperty("--c4-drop", (-(ROWS - r) * 100) + "%");
    slot.appendChild(d);
    requestAnimationFrame(function () { d.classList.add("is-in"); });
  }

  function syncHud() {
    els.wins.textContent = (wins > 0 && mode === "cpu") ? ("Victorias vs CPU: " + wins) : "";
    if (over) {
      els.turn.textContent = "Fin";
      els.turn.classList.remove("is-cpu");
    } else if (mode === "two") {
      if (turn === HUMAN) {
        els.turn.textContent = "Turno: Jugador 1 (Rojo)";
        els.turn.classList.remove("is-cpu");
      } else {
        els.turn.textContent = "Turno: Jugador 2 (Amarillo)";
        els.turn.classList.add("is-cpu");
      }
    } else {
      els.turn.textContent = (turn === HUMAN) ? "Tu turno" : "Pensando…";
      els.turn.classList.toggle("is-cpu", turn === CPU && !over);
    }
  }

  function drop(c, p) {
    var r = heights[c];
    board[r][c] = p;
    heights[c]++;
    paintDisc(r, c, p);
    return { r: r, c: c };
  }

  function endGame(winner, line) {
    over = true;
    if (line) line.forEach(function (cell) { slots[cell[0]][cell[1]].classList.add("is-win"); });
    if (winner === HUMAN) {
      if (mode === "cpu") {
        wins++;
        if (A.storage) A.storage.set(winsKey(), wins);
        els.overKicker.textContent = "¡Ganaste!";
        els.overTitle.textContent = "¡Cuatro en línea!";
        els.overText.textContent = "Le ganaste a la CPU. ¡Seguí así!";
      } else {
        els.overKicker.textContent = "¡Ganó Jugador 1!";
        els.overTitle.textContent = "¡Cuatro en línea!";
        els.overText.textContent = "Jugador 1 (Rojo) conecta cuatro.";
      }
      S.win();
      vibrate(50);
    } else if (winner === CPU) {
      if (mode === "cpu") {
        els.overKicker.textContent = "Perdiste";
        els.overTitle.textContent = "Gana la CPU";
        els.overText.textContent = "La CPU conectó cuatro. Probá otra vez.";
      } else {
        els.overKicker.textContent = "¡Ganó Jugador 2!";
        els.overTitle.textContent = "¡Cuatro en línea!";
        els.overText.textContent = "Jugador 2 (Amarillo) conecta cuatro.";
      }
      S.over();
      vibrate(80);
    } else {
      els.overKicker.textContent = "Empate";
      els.overTitle.textContent = "Tablero lleno";
      els.overText.textContent = "Nadie conectó cuatro. ¡Desempate!";
      S.hit();
    }
    syncHud();
    syncModeBtns();
    syncDiffBtns();
    // Deja ver la línea ganadora (pulso) antes de mostrar el resultado.
    els.btnResult.classList.add("c4-hidden");
    var token = ++overlayToken;
    setTimeout(function () {
      if (over && token === overlayToken) els.overlayOver.classList.remove("c4-hidden");
    }, 1200);
  }

  function playMove(c, p) {
    var placed = drop(c, p);
    var line = winFrom(placed.r, placed.c, p);
    if (line) { endGame(p, line); return; }
    if (isFull()) { endGame(0, null); return; }
    turn = (p === HUMAN) ? CPU : HUMAN;
    syncHud();
    if (mode === "cpu" && turn === CPU) {
      busy = true;
      setTimeout(function () {
        if (over || paused) { busy = false; return; }
        var col = chooseMove();
        busy = false;
        if (col >= 0) playMove(col, CPU);
      }, 260);
    }
  }

  function humanPlay(c) {
    if (over || busy || paused) return;
    if (mode === "cpu" && turn !== HUMAN) return;
    if (c < 0 || c >= COLS || heights[c] >= ROWS) return;
    S.blip();
    playMove(c, turn);
  }

  function newGame() {
    overlayToken++;
    paused = false;
    resetState();
    buildDom();
    syncHud();
    els.startWins.textContent = (wins > 0 && mode === "cpu") ? ("Victorias vs CPU: " + wins) : "";
    els.overlayStart.classList.add("c4-hidden");
    els.overlayOver.classList.add("c4-hidden");
    els.overlayPause.classList.add("c4-hidden");
    els.btnResult.classList.add("c4-hidden");
    if (els.btnPause) els.btnPause.textContent = "⏸ Pausa";
  }

  // ---------------------------- Pause ----------------------------
  function pause() {
    if (over || paused) return;
    paused = true;
    els.btnPause.textContent = "▶ Seguir";
    els.overlayPause.classList.remove("c4-hidden");
  }

  function resume() {
    if (over || !paused) return;
    paused = false;
    els.btnPause.textContent = "⏸ Pausa";
    els.overlayPause.classList.add("c4-hidden");
  }

  // ------------------------------ Entrada ------------------------------
  els.board.addEventListener("click", function (e) {
    var slot = e.target.closest ? e.target.closest(".c4-slot") : null;
    if (!slot) return;
    humanPlay(parseInt(slot.getAttribute("data-c"), 10));
  });

  els.board.addEventListener("pointerover", function (e) {
    if (over) return;
    if (mode === "cpu" && turn !== HUMAN) return;
    var slot = e.target.closest ? e.target.closest(".c4-slot") : null;
    if (!slot) return;
    highlight(parseInt(slot.getAttribute("data-c"), 10));
  });
  els.board.addEventListener("pointerleave", function () { highlight(-1); });

  function highlight(c) {
    for (var r = 0; r < ROWS; r++) {
      for (var cc = 0; cc < COLS; cc++) {
        slots[r][cc].classList.toggle("is-hl", cc === c && heights[c] < ROWS);
      }
    }
  }

  document.addEventListener("keydown", function (e) {
    if (over) return;
    if (e.key >= "1" && e.key <= "7") humanPlay(parseInt(e.key, 10) - 1);
  });

  function syncModeBtns() {
    els.modeBtns.forEach(function (o) { o.classList.toggle("is-active", o.getAttribute("data-mode") === mode); });
    Array.prototype.forEach.call(document.querySelectorAll(".c4-diff"), function (row) {
      row.style.display = (mode === "cpu") ? "" : "none";
    });
  }
  function syncDiffBtns() {
    els.diffBtns.forEach(function (o) { o.classList.toggle("is-active", o.getAttribute("data-diff") === diff); });
  }

  els.modeBtns.forEach(function (b) {
    b.addEventListener("click", function () {
      mode = b.getAttribute("data-mode");
      syncModeBtns();
      if (mode === "cpu" && A.storage) {
        wins = A.storage.getNum(winsKey(), 0);
        syncHud();
      }
    });
  });

  els.diffBtns.forEach(function (b) {
    b.addEventListener("click", function () {
      diff = b.getAttribute("data-diff");
      syncDiffBtns();
      if (mode === "cpu" && A.storage) {
        wins = A.storage.getNum(winsKey(), 0);
        syncHud();
      }
    });
  });

  els.btnNew.addEventListener("click", newGame);
  els.btnPlay.addEventListener("click", newGame);
  els.btnRetry.addEventListener("click", newGame);
  els.btnPause.addEventListener("click", function () { if (paused) resume(); else pause(); });
  els.btnResume.addEventListener("click", resume);
  els.btnPauseNew.addEventListener("click", newGame);

  els.btnView.addEventListener("click", function () {
    els.overlayOver.classList.add("c4-hidden");
    els.btnResult.classList.remove("c4-hidden");
  });
  els.btnResult.addEventListener("click", function () {
    els.overlayOver.classList.remove("c4-hidden");
    els.btnResult.classList.add("c4-hidden");
  });

  function syncMute() {
    els.btnMute.textContent = "Sonido: " + (typeof S.isMuted === "function" && S.isMuted() ? "OFF" : "ON");
  }
  els.btnMute.addEventListener("click", function () {
    if (typeof S.toggle === "function") S.toggle();
    syncMute();
  });

  // ------------------------------- Init ------------------------------
  syncMute();
  resetState();
  buildDom();
  syncHud();
  syncModeBtns();
  syncDiffBtns();
  els.startWins.textContent = (wins > 0 && mode === "cpu") ? ("Victorias vs CPU: " + wins) : "";
})();