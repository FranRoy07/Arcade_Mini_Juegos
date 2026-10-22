/* =====================================================================
   TRES EN RAYA — vs CPU (Fácil/Medio/Difícil) o 2 jugadores locales.
   Marcador persistente. En vs CPU, el turno inicial es al azar.
   ===================================================================== */
(function () {
  "use strict";

  var A = window.Arcade || {};
  var S = A.sound || { jump: function () {}, coin: function () {}, hit: function () {}, power: function () {}, over: function () {}, win: function () {}, blip: function () {}, ensure: function () {}, unlock: function () {}, isMuted: function () { return false; }, toggle: function () { return false; } };
  var storage = A.storage || { getNum: function (k, d) { return Number(localStorage.getItem(k) || d); }, set: function (k, v) { localStorage.setItem(k, v); } };

  var LINES = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6]
  ];
  function other(mark) { return mark === "X" ? "O" : "X"; }

  var els = {
    board: document.getElementById("board"),
    status: document.getElementById("status"),
    cells: Array.prototype.slice.call(document.querySelectorAll(".tt-cell")),
    labelX: document.getElementById("label-x"),
    labelO: document.getElementById("label-o"),
    scoreX: document.getElementById("score-x"),
    scoreO: document.getElementById("score-o"),
    scoreD: document.getElementById("score-d"),
    winline: document.getElementById("winline"),
    btnNew: document.getElementById("btn-new"),
    btnReset: document.getElementById("btn-reset"),
    diffWrap: document.getElementById("diff-wrap"),
    btnPause: document.getElementById("btn-pause"),
    overlayPause: document.getElementById("overlay-pause"),
    btnResume: document.getElementById("btn-resume"),
    btnPauseNew: document.getElementById("btn-pause-new"),
    mute: document.getElementById("btn-mute")
  };

  var board, turn, over;
  var paused = false;
  var mode = "cpu";            // cpu | p2
  var difficulty = "hard";     // easy | medium | hard
  var humanMark = "X", cpuMark = "O";
  var cpuTimer = null;

  function winsKey() { return "tateti_wins_" + difficulty; }
  function lossesKey() { return "tateti_losses_" + difficulty; }
  function drawsKey() { return "tateti_draws_" + difficulty; }

  var oldWins = storage.getNum("tateti_wins", 0);
  var oldLosses = storage.getNum("tateti_losses", 0);
  var oldDraws = storage.getNum("tateti_draws", 0);
  var wins = storage.getNum(winsKey(), oldWins);
  var losses = storage.getNum(lossesKey(), oldLosses);
  var draws = storage.getNum(drawsKey(), oldDraws);
  if (oldWins && !storage.getNum(winsKey(), 0)) storage.set(winsKey(), oldWins);
  if (oldLosses && !storage.getNum(lossesKey(), 0)) storage.set(lossesKey(), oldLosses);
  if (oldDraws && !storage.getNum(drawsKey(), 0)) storage.set(drawsKey(), oldDraws);

  function setScores() {
    els.scoreX.textContent = String(wins);
    els.scoreO.textContent = String(losses);
    els.scoreD.textContent = String(draws);
  }

  function updateLabels() {
    if (mode === "p2") {
      els.labelX.textContent = "J1";
      els.labelO.textContent = "J2";
    } else {
      els.labelX.textContent = humanMark === "X" ? "Vos" : "CPU";
      els.labelO.textContent = humanMark === "O" ? "Vos" : "CPU";
    }
  }

  function winnerOf(b) {
    for (var i = 0; i < LINES.length; i++) {
      var L = LINES[i];
      if (b[L[0]] && b[L[0]] === b[L[1]] && b[L[1]] === b[L[2]]) {
        return { player: b[L[0]], line: L };
      }
    }
    return board && b.indexOf("") === -1 ? { player: "draw", line: null } : null;
  }

  function newGame() {
    if (cpuTimer) { clearTimeout(cpuTimer); cpuTimer = null; }
    board = ["", "", "", "", "", "", "", "", ""];
    over = false;
    paused = false;
    if (mode === "cpu") {
      if (Math.random() < 0.5) { humanMark = "X"; cpuMark = "O"; }
      else { humanMark = "O"; cpuMark = "X"; }
    } else {
      humanMark = "X"; cpuMark = "O";
    }
    turn = "X";
    updateLabels();
    drawBoard();
    els.winline.style.display = "none";
    setStatusTurn();
    if (els.btnPause) els.btnPause.textContent = "⏸ Pausa";
    if (els.overlayPause) els.overlayPause.classList.add("tt-overlay--hidden");
    if (mode === "cpu" && turn === cpuMark) scheduleCpu();
  }

  // ---------------------------- Pause ----------------------------
  function pause() {
    if (over || paused) return;
    paused = true;
    els.btnPause.textContent = "▶ Seguir";
    els.overlayPause.classList.remove("tt-overlay--hidden");
  }

  function resume() {
    if (!paused) return;
    paused = false;
    els.btnPause.textContent = "⏸ Pausa";
    els.overlayPause.classList.add("tt-overlay--hidden");
    if (mode === "cpu" && turn === cpuMark) scheduleCpu();
  }

  function drawBoard() {
    for (var i = 0; i < 9; i++) {
      var c = els.cells[i];
      var v = board[i];
      c.textContent = v;
      c.classList.toggle("is-x", v === "X");
      c.classList.toggle("is-o", v === "O");
      c.classList.toggle("is-filled", !!v);
      c.classList.remove("is-win");
    }
  }

  function setStatus(txt) { els.status.textContent = txt; }

  function setStatusTurn() {
    if (over) return;
    if (mode === "p2") {
      setStatus("Turno de " + (turn === "X" ? "J1 (X)" : "J2 (O)"));
    } else if (turn === humanMark) {
      setStatus("Tu turno — jugás las " + humanMark);
    } else {
      setStatus("Turno de la CPU…");
    }
  }

  function play(i, who) {
    board[i] = who;
    var c = els.cells[i];
    c.textContent = who;
    c.classList.add(who === "X" ? "is-x" : "is-o", "is-filled");
    S.blip();
  }

  function finish(res) {
    over = true;
    var humanWon;
    if (res.player === "draw") {
      draws++; storage.set(drawsKey(), draws);
      setStatus("¡Empate!");
      S.power();
    } else {
      humanWon = (mode === "cpu" && res.player === humanMark);
      if (res.player === "X") { wins++; storage.set(winsKey(), wins); }
      else { losses++; storage.set(lossesKey(), losses); }
      if (mode === "p2") { setStatus(res.player === "X" ? "¡Gana J1 (X)!" : "¡Gana J2 (O)!"); S.win(); }
      else if (humanWon) { setStatus("¡Ganaste!"); S.win(); }
      else { setStatus("Gana la CPU…"); S.over(); }
    }
    if (res.line) {
      res.line.forEach(function (idx) { els.cells[idx].classList.add("is-win"); });
      showLine(res.line);
    }
    setScores();
  }

  function showLine(L) {
    var a = L[0], b = L[2];
    var ax = a % 3, ay = Math.floor(a / 3);
    var bx = b % 3, by = Math.floor(b / 3);
    var line = els.winline.querySelector("line");
    line.setAttribute("x1", ax + 0.5);
    line.setAttribute("y1", ay + 0.5);
    line.setAttribute("x2", bx + 0.5);
    line.setAttribute("y2", by + 0.5);
    els.winline.style.display = "block";
  }

  function canHumanPlay() {
    if (over || paused) return false;
    if (mode === "p2") return true;
    return turn === humanMark;
  }

  function move(i, who) {
    if (over || board[i]) return;
    play(i, who);
    var res = winnerOf(board);
    if (res) { finish(res); return; }
    turn = other(who);
    setStatusTurn();
    if (mode === "cpu" && turn === cpuMark) scheduleCpu();
  }

  function scheduleCpu() {
    if (cpuTimer) clearTimeout(cpuTimer);
    cpuTimer = setTimeout(function () {
      cpuTimer = null;
      if (over || paused || mode !== "cpu" || turn !== cpuMark) return;
      cpuMove();
    }, 320);
  }

  function cpuMove() {
    var mv = difficulty === "easy" ? randomMove()
      : difficulty === "medium" ? mediumMove()
      : bestMove(board, cpuMark);
    move(mv, cpuMark);
  }

  function randomMove() {
    var empty = [];
    for (var i = 0; i < 9; i++) if (!board[i]) empty.push(i);
    return empty[Math.floor(Math.random() * empty.length)];
  }

  function winningMoveFor(b, mark) {
    for (var i = 0; i < LINES.length; i++) {
      var L = LINES[i];
      var marks = 0, empty = -1;
      for (var k = 0; k < 3; k++) {
        if (b[L[k]] === mark) marks++;
        else if (!b[L[k]]) empty = L[k];
      }
      if (marks === 2 && empty >= 0) return empty;
    }
    return -1;
  }

  function mediumMove() {
    var win = winningMoveFor(board, cpuMark);
    if (win >= 0) return win;
    var block = winningMoveFor(board, humanMark);
    if (block >= 0) return block;
    if (!board[4]) return 4;
    var corners = [0, 2, 6, 8].filter(function (i) { return !board[i]; });
    if (corners.length && Math.random() < 0.75) return corners[Math.floor(Math.random() * corners.length)];
    return randomMove();
  }

  function bestMove(b, player) {
    var r = minimax(b, player, 0);
    return r.index;
  }

  function minimax(b, player, depth) {
    var res = winnerOf(b);
    if (res) {
      if (res.player === "draw") return { score: 0 };
      return { score: res.player === cpuMark ? (10 - depth) : (depth - 10) };
    }
    var empties = [];
    for (var i = 0; i < 9; i++) if (!b[i]) empties.push(i);

    var best = null;
    var isMax = player === cpuMark;
    for (var e = 0; e < empties.length; e++) {
      var idx = empties[e];
      b[idx] = player;
      var child = minimax(b, other(player), depth + 1);
      b[idx] = "";
      if (!best ||
          (isMax && child.score > best.score) ||
          (!isMax && child.score < best.score)) {
        best = { score: child.score, index: idx };
      }
    }
    return best;
  }

  // ----- Eventos -----
  els.cells.forEach(function (c) {
    c.addEventListener("click", function () {
      if (!canHumanPlay()) return;
      var i = Number(c.getAttribute("data-i"));
      if (board[i]) return;
      move(i, turn);
    });
  });

  els.btnNew.addEventListener("click", function () { S.ensure(); S.unlock(); newGame(); });
  els.btnReset.addEventListener("click", function () {
    wins = losses = draws = 0;
    ["easy", "medium", "hard"].forEach(function (d) {
      storage.set("tateti_wins_" + d, 0);
      storage.set("tateti_losses_" + d, 0);
      storage.set("tateti_draws_" + d, 0);
    });
    // Also clear old global keys for cleanliness
    storage.set("tateti_wins", 0);
    storage.set("tateti_losses", 0);
    storage.set("tateti_draws", 0);
    setScores();
  });

  Array.prototype.forEach.call(document.querySelectorAll(".tt-diff__btn"), function (btn) {
    btn.addEventListener("click", function () {
      difficulty = btn.getAttribute("data-diff");
      Array.prototype.forEach.call(document.querySelectorAll(".tt-diff__btn"), function (b) {
        b.classList.toggle("is-active", b === btn);
      });
      if (storage) {
        wins = storage.getNum(winsKey(), 0);
        losses = storage.getNum(lossesKey(), 0);
        draws = storage.getNum(drawsKey(), 0);
      }
      newGame();
    });
  });

  Array.prototype.forEach.call(document.querySelectorAll(".tt-mode__btn"), function (btn) {
    btn.addEventListener("click", function () {
      mode = btn.getAttribute("data-mode");
      Array.prototype.forEach.call(document.querySelectorAll(".tt-mode__btn"), function (b) {
        b.classList.toggle("is-active", b === btn);
      });
      if (els.diffWrap) els.diffWrap.hidden = (mode === "p2");
      if (storage) {
        wins = storage.getNum(winsKey(), 0);
        losses = storage.getNum(lossesKey(), 0);
        draws = storage.getNum(drawsKey(), 0);
      }
      newGame();
    });
  });

  document.addEventListener("keydown", function (e) {
    if (e.code === "KeyR") newGame();
  });

  // Pause
  els.btnPause.addEventListener("click", function () { if (paused) resume(); else pause(); });
  els.btnResume.addEventListener("click", resume);
  els.btnPauseNew.addEventListener("click", newGame);

  els.mute.textContent = "Sonido: " + (S.isMuted() ? "OFF" : "ON");
  els.mute.addEventListener("click", function () {
    var m = S.toggle();
    els.mute.textContent = "Sonido: " + (m ? "OFF" : "ON");
    if (!m) { S.ensure(); S.unlock(); }
  });

  setScores();
  newGame();
})();
