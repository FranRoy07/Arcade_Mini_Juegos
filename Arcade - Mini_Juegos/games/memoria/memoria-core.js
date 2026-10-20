/* =====================================================================
   Memoria · Motor compartido (Números e Imágenes y Sonidos)
   ---------------------------------------------------------------------
   Modos: Clásico (contra reloj), Zen (sin reloj), Niveles (supervivencia)
          y Duelo (2 jugadores por turnos).
   Dificultad, vista previa (memorizar) y récords por modo/dificultad.

   Uso:
     MemoriaCore.create({
       values,                       // valores distintos (p.ej. [1..12])
       pairsByDiff, timeByDiff,      // pares y segundos por dificultad
       previewByDiff, nivelBase,     // ms de vista previa / segundos base en Niveles
       minLevelPairs, maxLevelPairs,
       storageKey, globalBestKey,    // localStorage
       frontHTML(value),             // HTML de la cara frontal
       play(name),                   // sonido: click|right|wrong|win|over
       mute                          // { isMuted(), toggle() } opcional
     });
   ===================================================================== */
(function () {
  "use strict";

  var A = window.Arcade || {};
  var storage = A.storage || {
    get: function (k, d) {
      try {
        var v = window.localStorage.getItem(k);
        return v === null ? (d === undefined ? null : d) : v;
      } catch (e) { return d === undefined ? null : d; }
    },
    set: function (k, v) { try { window.localStorage.setItem(k, String(v)); } catch (e) { /* noop */ } }
  };

  var DIFF_NAME = { easy: "Fácil", normal: "Normal", hard: "Difícil" };

  var START_TEXT = {
    clasico: "Volteá dos cartas y encontrá todos los pares antes de que se acabe el tiempo.",
    zen: "Sin reloj: encontrá todos los pares a tu ritmo. El récord es por menos movimientos.",
    niveles: "Supervivencia: cada nivel suma un par y resta tiempo. ¿Hasta qué nivel llegás?",
    duelo: "2 jugadores por turnos. Acertar suma un punto y repite turno; fallar pasa el turno."
  };

  function byId(id) { return document.getElementById(id); }

  function shuffle(arr) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }

  function create(opts) {
    var values = (opts.values || []).slice();
    var pairsByDiff = opts.pairsByDiff || { easy: 6, normal: 8, hard: 10 };
    var timeByDiff = opts.timeByDiff || { easy: 45, normal: 30, hard: 40 };
    var previewByDiff = opts.previewByDiff || { easy: 4000, normal: 3000, hard: 2000 };
    var nivelBase = opts.nivelBase || { easy: 60, normal: 45, hard: 30 };
    var minLevelPairs = opts.minLevelPairs || 4;
    var maxLevelPairs = opts.maxLevelPairs || 12;
    var storageKey = opts.storageKey || "memoria_best";
    var globalBestKey = opts.globalBestKey || "memoria_best";
    var frontHTML = opts.frontHTML || function (v) { return String(v); };
    var play = opts.play || function () {};
    var mute = opts.mute || null;

    var maxPairs = Math.min(values.length, Math.max(pairsByDiff.easy, pairsByDiff.normal, pairsByDiff.hard));

    var els = {
      start: byId("overlay-start"),
      startText: byId("start-text"),
      modeChips: byId("mode-chips"),
      diffChips: byId("diff-chips"),
      btnPreview: byId("btn-preview"),
      btnPlay: byId("btn-play"),
      btnPause: byId("btn-pause"),
      overlayPause: byId("overlay-pause"),
      btnResume: byId("btn-resume"),
      btnPauseNew: byId("btn-pause-new"),
      statALabel: byId("stat-a-label"), statA: byId("stat-a"),
      statBLabel: byId("stat-b-label"), statB: byId("stat-b"),
      statCLabel: byId("stat-c-label"), statC: byId("stat-c"),
      timefill: byId("timefill"),
      timebar: document.querySelector(".mm-timebar"),
      record: byId("record"),
      board: byId("board"),
      mute: byId("btn-mute"),
      modal: byId("modal"),
      modalKicker: byId("modal-kicker"),
      modalTitle: byId("modal-title"),
      modalText: byId("modal-text"),
      modalRetry: byId("modal-retry"),
      modalChange: byId("modal-change")
    };

    var st = {
      mode: "clasico",
      diff: "normal",
      preview: false,
      paused: false,
      pairs: pairsByDiff.normal,
      level: 1,
      deck: [],
      first: null,
      lock: false,
      moves: 0,
      matched: 0,
      timeLeft: 30,
      timeMax: 30,
      elapsed: 0,
      timerId: null,
      started: false,
      phase: "menu",
      turn: 0,
      score: [0, 0]
    };

    // ------------------------------ Récords -----------------------------
    function readBest() {
      var raw = storage.get(storageKey, null);
      if (!raw) return {};
      try { return JSON.parse(raw) || {}; } catch (e) { return {}; }
    }
    function writeBest(obj) { storage.set(storageKey, JSON.stringify(obj)); }
    function getRecord(mode, diff) {
      var b = readBest();
      return (b[mode] && b[mode][diff] != null) ? b[mode][diff] : null;
    }
    function setRecord(mode, diff, val) {
      var b = readBest();
      if (!b[mode]) b[mode] = {};
      var cur = b[mode][diff];
      if (mode === "niveles") {
        if (cur == null || val > cur) b[mode][diff] = val;
      } else if (cur == null || val < cur) {
        b[mode][diff] = val;
      }
      writeBest(b);
    }
    function updateGlobalBest(moves) {
      var cur = parseFloat(storage.get(globalBestKey, "0"));
      if (isNaN(cur)) cur = 0;
      if (cur <= 0 || moves < cur) storage.set(globalBestKey, moves);
    }

    function updateRecord() {
      if (!els.record) return;
      if (st.mode === "duelo") { els.record.textContent = ""; return; }
      var val = getRecord(st.mode, st.diff);
      if (val == null) { els.record.textContent = "Sin récord todavía"; return; }
      if (st.mode === "niveles") {
        els.record.textContent = "Récord · " + DIFF_NAME[st.diff] + ": Nivel " + val;
      } else {
        els.record.textContent = "Récord · " + DIFF_NAME[st.diff] + ": " + val + " movimientos";
      }
    }

    // -------------------------------- HUD -------------------------------
    function updateHud() {
      if (st.mode === "niveles") {
        els.statALabel.textContent = "Nivel"; els.statA.textContent = String(st.level);
        els.statBLabel.textContent = "Tiempo"; els.statB.textContent = st.timeLeft + "s";
        els.statCLabel.textContent = "Pares"; els.statC.textContent = st.matched + " / " + st.pairs;
      } else if (st.mode === "duelo") {
        els.statALabel.textContent = "Jugador 1"; els.statA.textContent = String(st.score[0]);
        els.statBLabel.textContent = "Jugador 2"; els.statB.textContent = String(st.score[1]);
        els.statCLabel.textContent = "Turno"; els.statC.textContent = st.turn === 0 ? "Jugador 1" : "Jugador 2";
      } else if (st.mode === "zen") {
        els.statALabel.textContent = "Tiempo"; els.statA.textContent = st.elapsed + "s";
        els.statBLabel.textContent = "Movimientos"; els.statB.textContent = String(st.moves);
        els.statCLabel.textContent = "Pares"; els.statC.textContent = st.matched + " / " + st.pairs;
      } else {
        els.statALabel.textContent = "Tiempo"; els.statA.textContent = st.timeLeft + "s";
        els.statBLabel.textContent = "Movimientos"; els.statB.textContent = String(st.moves);
        els.statCLabel.textContent = "Pares"; els.statC.textContent = st.matched + " / " + st.pairs;
      }

      var showBar = st.mode === "clasico" || st.mode === "niveles";
      if (els.timebar) els.timebar.style.display = showBar ? "" : "none";
      if (showBar && els.timefill) {
        var pct = st.timeMax > 0 ? Math.max(0, (st.timeLeft / st.timeMax) * 100) : 0;
        els.timefill.style.width = pct + "%";
      }

      var low = showBar && st.timeLeft <= 5 && st.phase === "playing";
      if (els.statA) els.statA.classList.toggle("is-low", low);
      if (els.timefill) els.timefill.classList.toggle("is-low", low);
    }

    // ------------------------------- Reloj ------------------------------
    function stopClock() { if (st.timerId) { clearInterval(st.timerId); st.timerId = null; } }
    function startClock() {
      if (st.started || st.mode === "duelo" || st.paused) return;
      st.started = true;
      st.timerId = setInterval(function () {
        if (st.paused) return;
        if (st.mode === "zen") { st.elapsed++; updateHud(); return; }
        st.timeLeft--; updateHud();
        if (st.timeLeft <= 0) { stopClock(); onLose(); }
      }, 1000);
    }

    // ---------------------------- Pause ----------------------------
    function pause() {
      if (st.phase !== "playing" || st.paused) return;
      st.paused = true;
      els.btnPause.textContent = "▶ Seguir";
      els.overlayPause.classList.remove("mm-modal--hidden");
    }

    function resume() {
      if (st.phase !== "playing" || !st.paused) return;
      st.paused = false;
      els.btnPause.textContent = "⏸ Pausa";
      els.overlayPause.classList.add("mm-modal--hidden");
    }

    // ------------------------------ Tablero -----------------------------
    function chooseValues(n) {
      var pool = shuffle(values.slice()).slice(0, Math.min(n, values.length));
      var d = [];
      for (var i = 0; i < pool.length; i++) { d.push(pool[i]); d.push(pool[i]); }
      return shuffle(d);
    }

    function renderBoard() {
      els.board.innerHTML = "";
      els.board.classList.remove("mm-board--hidden");
      for (var i = 0; i < st.deck.length; i++) {
        var card = document.createElement("button");
        card.type = "button";
        card.className = "mm-card";
        card.setAttribute("data-index", String(i));
        card.setAttribute("aria-label", "Carta oculta");
        card.innerHTML =
          '<span class="mm-card__inner">' +
            '<span class="mm-card__face mm-card__face--back">?</span>' +
            '<span class="mm-card__face mm-card__face--front">' + frontHTML(st.deck[i]) + "</span>" +
          "</span>";
        card.addEventListener("click", onCardClick);
        els.board.appendChild(card);
      }
    }

    function nivelInfo(level) {
      var pairs = Math.min(minLevelPairs + (level - 1), maxPairs);
      var capLevel = 1 + (maxPairs - minLevelPairs);
      var over = Math.max(0, level - capLevel);
      var base = nivelBase[st.diff] || 45;
      var time = Math.max(12, base - over * 3);
      return { pairs: pairs, time: time };
    }

    function setupBoard(pairs, time, level) {
      stopClock();
      st.pairs = Math.min(pairs, maxPairs);
      st.level = level || 1;
      st.deck = chooseValues(st.pairs);
      st.first = null;
      st.lock = false;
      st.moves = 0;
      st.matched = 0;
      st.timeMax = time;
      st.timeLeft = time;
      st.elapsed = 0;
      st.started = false;
      st.phase = "setup";
      renderBoard();
      updateHud();
      updateRecord();
      runPreview();
    }

    // ---------------------------- Vista previa --------------------------
    function revealAll() {
      var cards = els.board.querySelectorAll(".mm-card");
      for (var i = 0; i < cards.length; i++) cards[i].classList.add("is-flipped");
    }
    function hideAll() {
      var cards = els.board.querySelectorAll(".mm-card");
      for (var i = 0; i < cards.length; i++) {
        if (!cards[i].classList.contains("is-matched")) cards[i].classList.remove("is-flipped", "is-wrong");
      }
    }
    function beginPlay() { st.phase = "playing"; st.lock = false; }
    function runPreview() {
      if (!st.preview) { beginPlay(); return; }
      st.phase = "preview";
      st.lock = true;
      revealAll();
      var ms = previewByDiff[st.diff] || 3000;
      setTimeout(function () {
        if (st.phase !== "preview") return;
        hideAll();
        beginPlay();
      }, ms);
    }

    // ------------------------------- Juego ------------------------------
    function onCardClick(e) {
      var card = e.currentTarget;
      if (st.phase !== "playing" || st.lock || st.paused) return;
      if (card.classList.contains("is-flipped") || card.classList.contains("is-matched")) return;

      startClock();
      card.classList.add("is-flipped");
      play("click");

      if (!st.first) { st.first = card; return; }

      st.lock = true;
      st.moves++;
      updateHud();

      var i1 = Number(st.first.getAttribute("data-index"));
      var i2 = Number(card.getAttribute("data-index"));

      if (st.deck[i1] === st.deck[i2]) {
        st.first.classList.add("is-matched");
        card.classList.add("is-matched");
        st.matched++;
        play("right");
        if (st.mode === "duelo") st.score[st.turn]++;
        st.first = null;
        st.lock = false;
        updateHud();
        if (st.matched === st.pairs) onComplete();
      } else {
        st.first.classList.add("is-wrong");
        card.classList.add("is-wrong");
        play("wrong");
        var a = st.first, b = card;
        st.first = null;
        if (st.mode === "duelo") { st.turn = st.turn === 0 ? 1 : 0; updateHud(); }
        setTimeout(function () {
          a.classList.remove("is-flipped", "is-wrong");
          b.classList.remove("is-flipped", "is-wrong");
          st.lock = false;
        }, 800);
      }
    }

    function onComplete() {
      stopClock();
      st.phase = "over";

      if (st.mode === "niveles") {
        play("win");
        setRecord("niveles", st.diff, st.level);
        updateRecord();
        setTimeout(function () {
          if (st.phase !== "over") return;
          var next = st.level + 1;
          var info = nivelInfo(next);
          setupBoard(info.pairs, info.time, next);
        }, 900);
        return;
      }

      if (st.mode === "duelo") {
        play("win");
        var titulo = st.score[0] === st.score[1]
          ? "¡Empate!"
          : (st.score[0] > st.score[1] ? "¡Gana el Jugador 1!" : "¡Gana el Jugador 2!");
        showModal("Fin del duelo", titulo, "Puntos: " + st.score[0] + " - " + st.score[1] + ".");
        return;
      }

      setRecord(st.mode, st.diff, st.moves);
      updateRecord();
      if (st.mode === "clasico" && st.diff === "normal") updateGlobalBest(st.moves);
      play("win");
      var extra = st.mode === "zen"
        ? "Tiempo: " + st.elapsed + "s."
        : "Te sobraron " + st.timeLeft + "s.";
      showModal("¡Completado!", "¡Ganaste!",
        "Encontraste los " + st.pairs + " pares en " + st.moves + " movimientos. " + extra);
    }

    function onLose() {
      stopClock();
      st.phase = "over";
      play("over");
      revealAll();
      if (st.mode === "niveles") {
        setRecord("niveles", st.diff, st.level);
        updateRecord();
        showModal("Sin tiempo", "¡Se acabó el tiempo!",
          "Llegaste al nivel " + st.level + " y encontraste " + st.matched + " de " + st.pairs + " pares.");
      } else {
        showModal("Sin tiempo", "¡Se acabó el tiempo!",
          "Encontraste " + st.matched + " de " + st.pairs + " pares en " + st.moves + " movimientos.");
      }
    }

    // ------------------------------- Modal ------------------------------
    function showModal(kicker, title, text) {
      if (els.modalKicker) els.modalKicker.textContent = kicker;
      if (els.modalTitle) els.modalTitle.textContent = title;
      if (els.modalText) els.modalText.textContent = text;
      if (els.modal) els.modal.classList.remove("mm-modal--hidden");
    }
    function hideModal() { if (els.modal) els.modal.classList.add("mm-modal--hidden"); }

    // ------------------------------- Flujo ------------------------------
    function startGame() {
      hideModal();
      hideStart();
      st.score = [0, 0];
      st.turn = 0;
      st.paused = false;
      if (st.mode === "niveles") {
        var info = nivelInfo(1);
        setupBoard(info.pairs, info.time, 1);
      } else {
        setupBoard(pairsByDiff[st.diff] || 8, timeByDiff[st.diff] || 30, 1);
      }
    }

    function showStart() {
      stopClock();
      st.phase = "menu";
      st.paused = false;
      hideModal();
      if (els.start) els.start.classList.remove("mm-start--hidden");
      if (els.board) els.board.classList.add("mm-board--hidden");
      if (els.overlayPause) els.overlayPause.classList.add("mm-modal--hidden");
      if (els.btnPause) els.btnPause.textContent = "⏸ Pausa";
      updateRecord();
      syncChips();
    }
    function hideStart() { if (els.start) els.start.classList.add("mm-start--hidden"); }

    // ------------------------------- Chips ------------------------------
    function syncChips() {
      if (els.modeChips) {
        Array.prototype.forEach.call(els.modeChips.querySelectorAll("[data-mode]"), function (b) {
          b.classList.toggle("is-active", b.getAttribute("data-mode") === st.mode);
        });
      }
      if (els.diffChips) {
        Array.prototype.forEach.call(els.diffChips.querySelectorAll("[data-diff]"), function (b) {
          b.classList.toggle("is-active", b.getAttribute("data-diff") === st.diff);
        });
      }
      if (els.btnPreview) {
        els.btnPreview.textContent = "Vista previa: " + (st.preview ? "ON" : "OFF");
        els.btnPreview.classList.toggle("is-active", st.preview);
      }
      if (els.startText) els.startText.textContent = START_TEXT[st.mode] || "";
    }

    function syncMute() {
      if (!els.mute || !mute) return;
      var m = mute.isMuted();
      els.mute.textContent = "Sonido: " + (m ? "OFF" : "ON");
      els.mute.classList.toggle("is-off", m);
    }

    // ------------------------------- Eventos ----------------------------
    if (els.btnPlay) els.btnPlay.addEventListener("click", startGame);
    if (els.btnPreview) els.btnPreview.addEventListener("click", function () {
      st.preview = !st.preview;
      syncChips();
    });
    if (els.modeChips) els.modeChips.addEventListener("click", function (e) {
      var b = e.target && e.target.closest ? e.target.closest("[data-mode]") : null;
      if (!b || !els.modeChips.contains(b)) return;
      st.mode = b.getAttribute("data-mode");
      syncChips();
      updateRecord();
    });
    if (els.diffChips) els.diffChips.addEventListener("click", function (e) {
      var b = e.target && e.target.closest ? e.target.closest("[data-diff]") : null;
      if (!b || !els.diffChips.contains(b)) return;
      st.diff = b.getAttribute("data-diff");
      syncChips();
      updateRecord();
    });
    if (els.mute && mute) els.mute.addEventListener("click", function () {
      mute.toggle();
      syncMute();
    });
    if (els.btnPause) els.btnPause.addEventListener("click", function () {
      if (st.paused) resume(); else pause();
    });
    if (els.btnResume) els.btnResume.addEventListener("click", resume);
    if (els.btnPauseNew) els.btnPauseNew.addEventListener("click", function () {
      st.paused = false;
      startGame();
    });
    if (els.modalRetry) els.modalRetry.addEventListener("click", function () { hideModal(); startGame(); });
    if (els.modalChange) els.modalChange.addEventListener("click", function () { showStart(); });

    // -------------------------------- Init ------------------------------
    syncChips();
    syncMute();
    showStart();

    return {
      start: startGame,
      menu: showStart,
      state: st
    };
  }

  window.MemoriaCore = { create: create };
})();
