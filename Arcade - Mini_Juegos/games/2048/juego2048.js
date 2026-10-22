/* =====================================================================
   2048 — grid DOM con deslizamiento animado
   Flechas/WASD + swipe. Score, récord y deshacer. Un solo archivo.
   ===================================================================== */
(function () {
  "use strict";

  var A = window.Arcade || {};
  var S = A.sound || { blip: function () {}, coin: function () {}, power: function () {}, win: function () {}, over: function () {}, ensure: function () {}, unlock: function () {}, isMuted: function () { return false; }, toggle: function () { return false; } };
  var storage = A.storage || { getNum: function (k, d) { return Number(localStorage.getItem(k) || d); }, set: function (k, v) { localStorage.setItem(k, v); } };

  var N = 4;
  var board = document.getElementById("board");
  var bg = document.getElementById("bg");
  var tilesLayer = document.getElementById("tiles");
  var els = {
    score: document.getElementById("score"),
    best: document.getElementById("best"),
    btnNew: document.getElementById("btn-new"),
    btnUndo: document.getElementById("btn-undo"),
    btnPause: document.getElementById("btn-pause"),
    overlay: document.getElementById("overlay"),
    overlayPause: document.getElementById("overlay-pause"),
    overlayTitle: document.getElementById("overlay-title"),
    overlayText: document.getElementById("overlay-text"),
    btnOverNew: document.getElementById("btn-over-new"),
    btnContinue: document.getElementById("btn-continue"),
    btnResume: document.getElementById("btn-resume"),
    btnPauseNew: document.getElementById("btn-pause-new"),
    mute: document.getElementById("btn-mute")
  };

  var grid, idc, score, best, won, over, animating, history, tile, gap;
  var tiles = [];
  var paused = false;
  best = storage.getNum("g2048_best", 0);

  // fondo 4x4
  (function buildBg() {
    for (var i = 0; i < N * N; i++) {
      var d = document.createElement("div");
      d.className = "g-cell";
      bg.appendChild(d);
    }
  })();

  function layout() {
    var size = board.clientWidth;
    if (!size) return;
    gap = Math.round(size * 0.028);
    tile = (size - gap * (N + 1)) / N;
    board.style.setProperty("--gap", gap + "px");
    board.style.setProperty("--tile", tile + "px");
    board.style.setProperty("--radius", Math.round(tile * 0.16) + "px");
    repositionAll();
  }

  function cellXY(r, c) {
    var step = tile + gap;
    return { x: gap + c * step, y: gap + r * step };
  }

  function positionTile(t, animate) {
    var p = cellXY(t.r, t.c);
    if (!animate) t.el.style.transition = "none";
    t.el.style.transform = "translate(" + p.x + "px," + p.y + "px)";
    if (!animate) { void t.el.offsetWidth; t.el.style.transition = ""; }
  }

  function repositionAll() {
    if (!tile) return;
    tiles.forEach(function (t) { positionTile(t, false); });
  }

  function makeTileEl(value) {
    var d = document.createElement("div");
    d.className = "g-tile g-v" + (value > 2048 ? "big" : value);
    d.textContent = value;
    d.setAttribute("data-value", value);
    return d;
  }

  function emptyGrid() {
    var g = [];
    for (var i = 0; i < N * N; i++) g.push(null);
    return g;
  }

  function newGame() {
    if (tiles) tiles.forEach(function (t) { t.el.remove(); });
    tiles = [];
    grid = emptyGrid();
    idc = 1;
    score = 0;
    won = false; over = false; animating = false; paused = false;
    history = [];
    els.btnUndo.disabled = true;
    layout();
    addTile();
    addTile();
    updateHud();
    els.overlay.classList.add("g-hidden");
    els.overlayPause.classList.add("g-hidden");
    if (els.btnPause) els.btnPause.textContent = "⏸ Pausa";
  }

  function addTile() {
    var empties = [];
    for (var i = 0; i < N * N; i++) if (!grid[i]) empties.push(i);
    if (!empties.length) return;
    var ci = empties[Math.floor(Math.random() * empties.length)];
    var value = Math.random() < 0.9 ? 2 : 4;
    var r = Math.floor(ci / N), c = ci % N;
    var t = { id: idc++, value: value, r: r, c: c, el: makeTileEl(value) };
    t.el.classList.add("is-new");
    tilesLayer.appendChild(t.el);
    tiles.push(t);
    grid[ci] = t;
    positionTile(t, false);
  }

  function updateHud() {
    els.score.textContent = String(score);
    els.best.textContent = String(best);
  }

  function snapshot() {
    return {
      score: score,
      tiles: tiles.map(function (t) { return { value: t.value, r: t.r, c: t.c }; })
    };
  }

  function undo() {
    if (!history.length || animating || over) return;
    var prev = history.pop();
    tiles.forEach(function (t) { t.el.remove(); });
    tiles = [];
    grid = emptyGrid();
    score = prev.score;
    prev.tiles.forEach(function (d) {
      var t = { id: idc++, value: d.value, r: d.r, c: d.c, el: makeTileEl(d.value) };
      tilesLayer.appendChild(t.el);
      tiles.push(t);
      grid[d.r * N + d.c] = t;
      positionTile(t, false);
    });
    els.btnUndo.disabled = history.length === 0;
    updateHud();
    els.overlay.classList.add("g-hidden");
    over = false;
  }

  // ---------------------------- Pause ----------------------------
  function pause() {
    if (over || paused) return;
    paused = true;
    els.btnPause.textContent = "▶ Seguir";
    els.overlayPause.classList.remove("g-hidden");
  }

  function resume() {
    if (over || !paused) return;
    paused = false;
    els.btnPause.textContent = "⏸ Pausa";
    els.overlayPause.classList.add("g-hidden");
  }

  function pulseBest() {
    if (!els.best) return;
    els.best.classList.remove("is-record");
    void els.best.offsetWidth;
    els.best.classList.add("is-record");
    setTimeout(function () { if (els.best) els.best.classList.remove("is-record"); }, 650);
  }

  function getLines(dir) {
    var lines = [];
    var i, c, r;
    if (dir === "left") {
      for (r = 0; r < N; r++) { var a = []; for (c = 0; c < N; c++) a.push(r * N + c); lines.push(a); }
    } else if (dir === "right") {
      for (r = 0; r < N; r++) { var b = []; for (c = N - 1; c >= 0; c--) b.push(r * N + c); lines.push(b); }
    } else if (dir === "up") {
      for (c = 0; c < N; c++) { var d = []; for (r = 0; r < N; r++) d.push(r * N + c); lines.push(d); }
    } else {
      for (c = 0; c < N; c++) { var e = []; for (r = N - 1; r >= 0; r--) e.push(r * N + c); lines.push(e); }
    }
    return lines;
  }

  function move(dir) {
    if (animating || over || paused) return;
    var prev = snapshot();
    var lines = getLines(dir);
    var newGrid = emptyGrid();
    var merges = [];
    var moved = false;

    lines.forEach(function (line) {
      var seq = [];
      line.forEach(function (ci) { if (grid[ci]) seq.push(grid[ci]); });
      var out = [];
      var i = 0;
      while (i < seq.length) {
        if (i + 1 < seq.length && seq[i].value === seq[i + 1].value) {
          out.push({ merge: [seq[i], seq[i + 1]] });
          i += 2;
        } else { out.push({ tile: seq[i] }); i += 1; }
      }
      out.forEach(function (o, k) {
        var ci = line[k];
        var r = Math.floor(ci / N), c = ci % N;
        if (o.merge) {
          var a = o.merge[0], b = o.merge[1];
          a.r = r; a.c = c; b.r = r; b.c = c;
          newGrid[ci] = a;
          merges.push({ survivor: a, absorbed: b, value: a.value * 2 });
          moved = true;
        } else {
          var t = o.tile;
          if (t.r !== r || t.c !== c) moved = true;
          t.r = r; t.c = c;
          newGrid[ci] = t;
        }
      });
    });

    if (!moved) return;

    history.push(prev);
    if (history.length > 5) history.shift();
    els.btnUndo.disabled = false;

    grid = newGrid;
    animating = true;
    tiles.forEach(function (t) { positionTile(t, true); });

    setTimeout(function () {
      merges.forEach(function (m) {
        m.absorbed.el.remove();
        tiles = tiles.filter(function (t) { return t !== m.absorbed; });
        m.survivor.value = m.value;
        m.survivor.el.textContent = m.value;
        m.survivor.el.className = "g-tile g-v" + (m.value > 2048 ? "big" : m.value) + " is-pop";
        setTimeout(function () { if (m.survivor.el) m.survivor.el.classList.remove("is-pop"); }, 160);
        score += m.value;
        if (m.value >= 2048 && !won) won = true;
      });
      updateHud();
      if (score > best) { best = score; storage.set("g2048_best", best); pulseBest(); }
      updateHud();
      addTile();
      animating = false;

      if (won) { showOverlay(true); return; }
      if (isGameOver()) { showOverlay(false); }
    }, 130);
  }

  function isGameOver() {
    for (var i = 0; i < N * N; i++) if (!grid[i]) return false;
    for (var r = 0; r < N; r++) {
      for (var c = 0; c < N; c++) {
        var v = grid[r * N + c].value;
        if (c < N - 1 && grid[r * N + c + 1].value === v) return false;
        if (r < N - 1 && grid[(r + 1) * N + c].value === v) return false;
      }
    }
    return true;
  }

  function showOverlay(isWin) {
    over = true;
    els.overlayTitle.textContent = isWin ? "¡Llegaste a 2048!" : "Sin movimientos";
    els.overlayText.textContent = isWin
      ? "¡Impresionante! Podés seguir jugando para superar tu récord."
      : "Se llenó el tablero. Puntaje final: " + score;
    els.btnContinue.style.display = isWin ? "" : "none";
    els.overlay.classList.remove("g-hidden");
    isWin ? S.win() : S.over();
  }

  // ----- Entrada -----
  var KEYMAP = {
    ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down",
    KeyA: "left", KeyD: "right", KeyW: "up", KeyS: "down"
  };
  document.addEventListener("keydown", function (e) {
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].indexOf(e.code) >= 0) e.preventDefault();
    if (over || paused) return;
    if (KEYMAP[e.code]) move(KEYMAP[e.code]);
  });

  var sx = 0, sy = 0, tracking = false;
  board.addEventListener("pointerdown", function (e) { if (!over && !paused) { sx = e.clientX; sy = e.clientY; tracking = true; } });
  board.addEventListener("pointerup", function (e) {
    if (!tracking || over || paused) return;
    tracking = false;
    var dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.abs(dx) < 24 && Math.abs(dy) < 24) return;
    if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? "right" : "left");
    else move(dy > 0 ? "down" : "up");
  });

  els.btnNew.addEventListener("click", function () { S.ensure(); S.unlock(); paused = false; newGame(); });
  els.btnOverNew.addEventListener("click", function () { S.ensure(); S.unlock(); paused = false; newGame(); });
  els.btnContinue.addEventListener("click", function () { over = false; els.overlay.classList.add("g-hidden"); });
  els.btnUndo.addEventListener("click", undo);
  els.btnPause.addEventListener("click", function () { if (paused) resume(); else pause(); });
  els.btnResume.addEventListener("click", resume);
  els.btnPauseNew.addEventListener("click", function () { paused = false; newGame(); });

  els.mute.textContent = "Sonido: " + (S.isMuted() ? "OFF" : "ON");
  els.mute.addEventListener("click", function () {
    var m = S.toggle();
    els.mute.textContent = "Sonido: " + (m ? "OFF" : "ON");
    if (!m) { S.ensure(); S.unlock(); }
  });

  window.addEventListener("resize", layout);

  layout();
  newGame();
})();
