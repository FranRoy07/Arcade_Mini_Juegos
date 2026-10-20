/* =====================================================================
   DAMAS — 8×8. vs CPU o 2 Jugadores local.
   Captura obligatoria (si hay captura disponible, es obligatoria).
   Coronación en fila final. Récord = victorias vs CPU ("damas_wins").
   ===================================================================== */
(function () {
  "use strict";

  var A = window.Arcade || {};
  var S = A.sound || { blip: function () {}, coin: function () {}, hit: function () {}, win: function () {}, over: function () {} };
  var vibrate = A.vibrate || function () {};

  var N = 8;
  var WINS_KEY = "damas_wins";
  function winsKey() { return "damas_wins_" + diff; }
  var DIFFS = { easy: { depth: 2, miss: 0.35 }, normal: { depth: 4, miss: 0.08 }, hard: { depth: 6, miss: 0 } };

  var EMPTY = 0, P1 = 1, P2 = 2, P1K = 3, P2K = 4;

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
    modeBtns: Array.prototype.slice.call(document.querySelectorAll(".dm-mode__btn")),
    diffBtns: Array.prototype.slice.call(document.querySelectorAll(".dm-diff__btn"))
  };
  if (!els.board) return;

  var board = [];
  var cells = [];
  var turn = P1;
  var over = false;
  var busy = false;
  var paused = false;
  var diff = "normal";
  var mode = "cpu";
  var overlayToken = 0;
  var oldWins = A.storage ? A.storage.getNum(WINS_KEY, 0) : 0;
  var wins = A.storage ? A.storage.getNum(winsKey(), oldWins) : 0;
  if (oldWins && !A.storage.getNum(winsKey(), 0)) A.storage.set(winsKey(), oldWins);
  var selected = null;
  var targets = [];
  var chainPiece = null;

  // ------------------------------ Helpers ------------------------------
  function inb(r, c) { return r >= 0 && r < N && c >= 0 && c < N; }
  function isDark(r, c) { return (r + c) % 2 === 1; }
  function piecePlayer(v) {
    if (v === P1 || v === P1K) return P1;
    if (v === P2 || v === P2K) return P2;
    return 0;
  }
  function isKing(v) { return v === P1K || v === P2K; }
  function cloneBoard(b) { var o = []; for (var i = 0; i < N; i++) o.push(b[i].slice()); return o; }

  function moveDirs(v) {
    if (isKing(v)) return [[-1, -1], [-1, 1], [1, -1], [1, 1]];
    if (v === P1) return [[-1, -1], [-1, 1]];
    if (v === P2) return [[1, -1], [1, 1]];
    return [];
  }

  function simpleMovesFor(r, c, b) {
    var v = b[r][c];
    if (v === EMPTY) return [];
    var out = [], dirs = moveDirs(v);
    for (var d = 0; d < dirs.length; d++) {
      var nr = r + dirs[d][0], nc = c + dirs[d][1];
      if (inb(nr, nc) && b[nr][nc] === EMPTY) out.push({ r: nr, c: nc, cap: null });
    }
    return out;
  }

  function capturesFor(r, c, b) {
    var v = b[r][c];
    if (v === EMPTY) return [];
    var p = piecePlayer(v), out = [], dirs = moveDirs(v);
    for (var d = 0; d < dirs.length; d++) {
      var mr = r + dirs[d][0], mc = c + dirs[d][1];
      var lr = r + dirs[d][0] * 2, lc = c + dirs[d][1] * 2;
      if (inb(lr, lc) && b[mr][mc] !== EMPTY && piecePlayer(b[mr][mc]) !== p && b[lr][lc] === EMPTY) {
        out.push({ r: lr, c: lc, cap: { r: mr, c: mc } });
      }
    }
    return out;
  }

  function hasCapture(player, b) {
    for (var r = 0; r < N; r++)
      for (var c = 0; c < N; c++)
        if (piecePlayer(b[r][c]) === player && capturesFor(r, c, b).length > 0) return true;
    return false;
  }

  function selectablePieces(player, b) {
    var mustCap = hasCapture(player, b), out = [];
    for (var r = 0; r < N; r++) {
      for (var c = 0; c < N; c++) {
        if (piecePlayer(b[r][c]) !== player) continue;
        if (mustCap) { if (capturesFor(r, c, b).length > 0) out.push({ r: r, c: c }); }
        else if (simpleMovesFor(r, c, b).length > 0) out.push({ r: r, c: c });
      }
    }
    return out;
  }

  function targetsFor(r, c, b) {
    if (hasCapture(piecePlayer(b[r][c]), b)) return capturesFor(r, c, b);
    return simpleMovesFor(r, c, b);
  }

  function findTarget(r, c) {
    for (var i = 0; i < targets.length; i++) {
      if (targets[i].r === r && targets[i].c === c) return targets[i];
    }
    return null;
  }

  function canHumanAct() { return mode === "two" || turn === P1; }

  // ------------------------------ Board ------------------------------
  function resetBoard() {
    board = [];
    for (var r = 0; r < N; r++) board.push(new Array(N).fill(EMPTY));
    for (var r = 0; r < 3; r++) for (var c = 0; c < N; c++) if (isDark(r, c)) board[r][c] = P2;
    for (var r = 5; r < N; r++) for (var c = 0; c < N; c++) if (isDark(r, c)) board[r][c] = P1;
    turn = P1;
    over = false;
    busy = false;
    selected = null;
    targets = [];
    chainPiece = null;
  }

  function buildDom() {
    els.board.innerHTML = "";
    cells = [];
    for (var r = 0; r < N; r++) cells.push(new Array(N));
    for (var r = 0; r < N; r++) {
      for (var c = 0; c < N; c++) {
        var cell = document.createElement("div");
        cell.className = "dm-cell " + (isDark(r, c) ? "is-dark" : "is-light");
        cell.setAttribute("data-r", String(r));
        cell.setAttribute("data-c", String(c));
        cell.setAttribute("role", "gridcell");
        els.board.appendChild(cell);
        cells[r][c] = cell;
      }
    }
  }

  function render() {
    for (var r = 0; r < N; r++) {
      for (var c = 0; c < N; c++) {
        cells[r][c].classList.remove("is-selectable", "is-target", "is-capture-target", "is-selected", "is-last-move");
        cells[r][c].innerHTML = "";
      }
    }
    for (var r = 0; r < N; r++) {
      for (var c = 0; c < N; c++) {
        var v = board[r][c];
        if (v === EMPTY) continue;
        var piece = document.createElement("div");
        piece.className = "dm-piece " + (piecePlayer(v) === P1 ? "dm-piece--p1" : "dm-piece--p2");
        if (isKing(v)) piece.classList.add("is-king");
        cells[r][c].appendChild(piece);
      }
    }
    if (!over && !busy && canHumanAct()) {
      var sel = selectablePieces(turn, board);
      for (var i = 0; i < sel.length; i++) cells[sel[i].r][sel[i].c].classList.add("is-selectable");
    }
    if (selected) {
      cells[selected.r][selected.c].classList.add("is-selected");
      for (var i = 0; i < targets.length; i++) {
        var t = targets[i];
        cells[t.r][t.c].classList.add("is-target");
        if (t.cap) cells[t.r][t.c].classList.add("is-capture-target");
      }
    }
  }

  // ------------------------------ HUD ------------------------------
  function syncHud() {
    els.wins.textContent = (wins > 0 && mode === "cpu") ? ("Victorias vs CPU: " + wins) : "";
    if (over) {
      els.turn.textContent = "Fin";
      els.turn.classList.remove("is-cpu");
    } else if (mode === "two") {
      els.turn.textContent = turn === P1 ? "Turno: Jugador 1 (Rojo)" : "Turno: Jugador 2 (Blanco)";
      els.turn.classList.toggle("is-cpu", turn === P2);
    } else {
      els.turn.textContent = turn === P1 ? "Tu turno" : "Pensando\u2026";
      els.turn.classList.toggle("is-cpu", turn === P2);
    }
  }

  // ------------------------------ Game Logic ------------------------------
  function applyStep(r, c, target) {
    var v = board[r][c];
    board[r][c] = EMPTY;
    if (target.cap) board[target.cap.r][target.cap.c] = EMPTY;
    var promoted = false;
    if (v === P1 && target.r === 0) { v = P1K; promoted = true; }
    if (v === P2 && target.r === N - 1) { v = P2K; promoted = true; }
    board[target.r][target.c] = v;
    return promoted;
  }

  function executeMove(r, c, target) {
    var promoted = applyStep(r, c, target);
    S.blip();
    if (target.cap && !promoted) {
      var more = capturesFor(target.r, target.c, board);
      if (more.length > 0) {
        chainPiece = { r: target.r, c: target.c };
        selected = { r: target.r, c: target.c };
        targets = more;
        render();
        return;
      }
    }
    selected = null;
    targets = [];
    chainPiece = null;
    switchTurn();
  }

  function switchTurn() {
    var next = turn === P1 ? P2 : P1;
    if (selectablePieces(next, board).length === 0) { endGame(turn); return; }
    turn = next;
    syncHud();
    render();
    if (mode === "cpu" && turn === P2 && !over) {
      busy = true;
      syncHud();
      setTimeout(cpuMove, 400);
    }
  }

  function endGame(winner) {
    over = true;
    busy = false;
    selected = null;
    targets = [];
    chainPiece = null;
    if (winner === P1) {
      if (mode === "cpu") {
        wins++;
        if (A.storage) A.storage.set(winsKey(), wins);
        els.overKicker.textContent = "\u00a1Ganaste!";
        els.overTitle.textContent = "\u00a1Victoria!";
        els.overText.textContent = "Le ganaste a la CPU. \u00a1Segu\u00ed as\u00ed!";
      } else {
        els.overKicker.textContent = "\u00a1Gan\u00f3 Jugador 1!";
        els.overTitle.textContent = "\u00a1Victoria!";
        els.overText.textContent = "Jugador 1 (Rojo) captur\u00f3 todas las piezas rivales.";
      }
      S.win();
      vibrate(50);
    } else {
      if (mode === "cpu") {
        els.overKicker.textContent = "Perdiste";
        els.overTitle.textContent = "Gana la CPU";
        els.overText.textContent = "La CPU captur\u00f3 todas tus piezas. Prob\u00e1 otra vez.";
      } else {
        els.overKicker.textContent = "\u00a1Gan\u00f3 Jugador 2!";
        els.overTitle.textContent = "\u00a1Victoria!";
        els.overText.textContent = "Jugador 2 (Blanco) captur\u00f3 todas las piezas rivales.";
      }
      S.over();
      vibrate(80);
    }
    syncHud();
    syncModeBtns();
    syncDiffBtns();
    render();
    els.btnResult.classList.add("dm-hidden");
    var token = ++overlayToken;
    setTimeout(function () {
      if (over && token === overlayToken) els.overlayOver.classList.remove("dm-hidden");
    }, 1200);
  }

  // ------------------------------ CPU AI ------------------------------
  function evaluate(b) {
    var score = 0;
    for (var r = 0; r < N; r++) {
      for (var c = 0; c < N; c++) {
        var v = b[r][c];
        if (v === EMPTY) continue;
        var p = piecePlayer(v), king = isKing(v);
        var val = king ? 175 : 100;
        if (!king) val += (p === P1 ? (N - 1 - r) : r) * 5;
        if (c === 0 || c === N - 1) val += 8;
        if (p === P1 && r === N - 1) val += 6;
        if (p === P2 && r === 0) val += 6;
        score += (p === P2) ? val : -val;
      }
    }
    return score;
  }

  function captureSeqs(origR, origC, r, c, b, steps, caps) {
    var options = capturesFor(r, c, b);
    if (options.length === 0) {
      return steps.length > 0 ? [{ from: { r: origR, c: origC }, steps: steps, captured: caps }] : [];
    }
    var results = [];
    for (var i = 0; i < options.length; i++) {
      var opt = options[i];
      var b2 = cloneBoard(b);
      var v = b2[r][c];
      b2[r][c] = EMPTY;
      b2[opt.cap.r][opt.cap.c] = EMPTY;
      var promoted = false;
      if (v === P1 && opt.r === 0) { v = P1K; promoted = true; }
      if (v === P2 && opt.r === N - 1) { v = P2K; promoted = true; }
      b2[opt.r][opt.c] = v;
      var ns = steps.concat([{ r: opt.r, c: opt.c, cap: { r: opt.cap.r, c: opt.cap.c } }]);
      var nc = caps.concat([{ r: opt.cap.r, c: opt.cap.c }]);
      if (promoted) {
        results.push({ from: { r: origR, c: origC }, steps: ns, captured: nc });
      } else {
        var sub = captureSeqs(origR, origC, opt.r, opt.c, b2, ns, nc);
        if (sub.length > 0) results = results.concat(sub);
        else results.push({ from: { r: origR, c: origC }, steps: ns, captured: nc });
      }
    }
    return results;
  }

  function allMoves(player, b) {
    var mustCap = hasCapture(player, b), moves = [];
    for (var r = 0; r < N; r++) {
      for (var c = 0; c < N; c++) {
        if (piecePlayer(b[r][c]) !== player) continue;
        if (mustCap) {
          var seqs = captureSeqs(r, c, r, c, b, [], []);
          for (var i = 0; i < seqs.length; i++) moves.push(seqs[i]);
        } else {
          var sms = simpleMovesFor(r, c, b);
          for (var j = 0; j < sms.length; j++) {
            moves.push({ from: { r: r, c: c }, steps: [{ r: sms[j].r, c: sms[j].c, cap: null }], captured: [] });
          }
        }
      }
    }
    return moves;
  }

  function applyFullMove(b, move) {
    var b2 = cloneBoard(b);
    var v = b2[move.from.r][move.from.c];
    b2[move.from.r][move.from.c] = EMPTY;
    for (var i = 0; i < move.captured.length; i++) b2[move.captured[i].r][move.captured[i].c] = EMPTY;
    var last = move.steps[move.steps.length - 1];
    if (v === P1 && last.r === 0) v = P1K;
    if (v === P2 && last.r === N - 1) v = P2K;
    b2[last.r][last.c] = v;
    return b2;
  }

  function minimax(b, depth, alpha, beta, maximizing) {
    var player = maximizing ? P2 : P1;
    var moves = allMoves(player, b);
    if (moves.length === 0) return maximizing ? -100000 - depth : 100000 + depth;
    if (depth === 0) return evaluate(b);
    if (maximizing) {
      var best = -Infinity;
      for (var i = 0; i < moves.length; i++) {
        var sc = minimax(applyFullMove(b, moves[i]), depth - 1, alpha, beta, false);
        if (sc > best) best = sc;
        if (best > alpha) alpha = best;
        if (beta <= alpha) break;
      }
      return best;
    }
    var best2 = Infinity;
    for (var j = 0; j < moves.length; j++) {
      var sc2 = minimax(applyFullMove(b, moves[j]), depth - 1, alpha, beta, true);
      if (sc2 < best2) best2 = sc2;
      if (best2 < beta) beta = best2;
      if (beta <= alpha) break;
    }
    return best2;
  }

  function chooseCpuMove() {
    var moves = allMoves(P2, board);
    if (!moves.length) return null;
    var cfg = DIFFS[diff] || DIFFS.normal;
    if (Math.random() < cfg.miss) return moves[Math.floor(Math.random() * moves.length)];
    var best = -Infinity, bestList = [];
    for (var i = 0; i < moves.length; i++) {
      var sc = minimax(applyFullMove(board, moves[i]), cfg.depth - 1, -Infinity, Infinity, false);
      if (sc > best) { best = sc; bestList = [moves[i]]; }
      else if (sc === best) bestList.push(moves[i]);
    }
    return bestList[Math.floor(Math.random() * bestList.length)];
  }

  function cpuMove() {
    if (over || paused) { busy = false; return; }
    var move = chooseCpuMove();
    if (!move) { busy = false; endGame(P1); return; }
    var i = 0, pos = { r: move.from.r, c: move.from.c }, pv = board[pos.r][pos.c];
    function next() {
      if (over) { busy = false; return; }
      if (i >= move.steps.length) { busy = false; switchTurn(); return; }
      var step = move.steps[i];
      board[pos.r][pos.c] = EMPTY;
      if (step.cap) board[step.cap.r][step.cap.c] = EMPTY;
      var v = pv;
      if (v === P1 && step.r === 0) v = P1K;
      if (v === P2 && step.r === N - 1) v = P2K;
      board[step.r][step.c] = v;
      pv = v;
      pos = { r: step.r, c: step.c };
      S.blip();
      render();
      i++;
      setTimeout(next, 300);
    }
    next();
  }

  // ------------------------------ Input ------------------------------
  function onCellClick(r, c) {
    if (over || busy || paused) return;
    if (!canHumanAct()) return;

    if (chainPiece) {
      var t0 = findTarget(r, c);
      if (t0) executeMove(chainPiece.r, chainPiece.c, t0);
      return;
    }

    if (selected) {
      var t = findTarget(r, c);
      if (t) { executeMove(selected.r, selected.c, t); return; }
    }

    if (piecePlayer(board[r][c]) === turn) {
      var sel = selectablePieces(turn, board);
      for (var i = 0; i < sel.length; i++) {
        if (sel[i].r === r && sel[i].c === c) {
          selected = { r: r, c: c };
          targets = targetsFor(r, c, board);
          S.blip();
          render();
          return;
        }
      }
    }

    if (selected) { selected = null; targets = []; render(); }
  }

  els.board.addEventListener("click", function (e) {
    var cell = e.target.closest ? e.target.closest(".dm-cell") : null;
    if (!cell) return;
    onCellClick(parseInt(cell.getAttribute("data-r"), 10), parseInt(cell.getAttribute("data-c"), 10));
  });

  // ------------------------------ Controls ------------------------------
  function syncModeBtns() {
    els.modeBtns.forEach(function (o) { o.classList.toggle("is-active", o.getAttribute("data-mode") === mode); });
    Array.prototype.forEach.call(document.querySelectorAll(".dm-diff"), function (row) {
      row.style.display = (mode === "cpu") ? "" : "none";
    });
  }
  function syncDiffBtns() {
    els.diffBtns.forEach(function (o) { o.classList.toggle("is-active", o.getAttribute("data-diff") === diff); });
  }

  els.modeBtns.forEach(function (b) {
    b.addEventListener("click", function () { mode = b.getAttribute("data-mode"); syncModeBtns(); if (mode === "cpu" && A.storage) { wins = A.storage.getNum(winsKey(), 0); syncHud(); } });
  });
  els.diffBtns.forEach(function (b) {
    b.addEventListener("click", function () { diff = b.getAttribute("data-diff"); syncDiffBtns(); if (mode === "cpu" && A.storage) { wins = A.storage.getNum(winsKey(), 0); syncHud(); } });
  });

  function newGame() {
    overlayToken++;
    paused = false;
    resetBoard();
    syncHud();
    render();
    els.startWins.textContent = (wins > 0 && mode === "cpu") ? ("Victorias vs CPU: " + wins) : "";
    els.overlayStart.classList.add("dm-hidden");
    els.overlayOver.classList.add("dm-hidden");
    els.overlayPause.classList.add("dm-hidden");
    els.btnResult.classList.add("dm-hidden");
    if (els.btnPause) els.btnPause.textContent = "⏸ Pausa";
  }

  // ---------------------------- Pause ----------------------------
  function pause() {
    if (over || paused) return;
    paused = true;
    els.btnPause.textContent = "▶ Seguir";
    els.overlayPause.classList.remove("dm-hidden");
  }

  function resume() {
    if (over || !paused) return;
    paused = false;
    els.btnPause.textContent = "⏸ Pausa";
    els.overlayPause.classList.add("dm-hidden");
  }

  els.btnNew.addEventListener("click", newGame);
  els.btnPlay.addEventListener("click", newGame);
  els.btnRetry.addEventListener("click", newGame);
  els.btnPause.addEventListener("click", function () { if (paused) resume(); else pause(); });
  els.btnResume.addEventListener("click", resume);
  els.btnPauseNew.addEventListener("click", newGame);

  els.btnView.addEventListener("click", function () {
    els.overlayOver.classList.add("dm-hidden");
    els.btnResult.classList.remove("dm-hidden");
  });
  els.btnResult.addEventListener("click", function () {
    els.overlayOver.classList.remove("dm-hidden");
    els.btnResult.classList.add("dm-hidden");
  });

  function syncMute() {
    els.btnMute.textContent = "Sonido: " + (typeof S.isMuted === "function" && S.isMuted() ? "OFF" : "ON");
  }
  els.btnMute.addEventListener("click", function () {
    if (typeof S.toggle === "function") S.toggle();
    syncMute();
  });

  // ------------------------------ Init ------------------------------
  syncMute();
  resetBoard();
  buildDom();
  render();
  syncHud();
  syncModeBtns();
  syncDiffBtns();
  els.startWins.textContent = (wins > 0 && mode === "cpu") ? ("Victorias vs CPU: " + wins) : "";
})();
