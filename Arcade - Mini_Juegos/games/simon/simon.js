/* =====================================================================
   SIMÓN DICE — repetí la secuencia de colores
   Usa Arcade.sound (tonos) y Arcade.storage (récord).
   ===================================================================== */
(function () {
  "use strict";

  var Arcade = window.Arcade || {};
  var sound = Arcade.sound || {};

  var BEST_KEY = "simon_best";
  function bestKey() { return "simon_best_" + mode + "_" + diff; }
  var FREQ = [261.63, 329.63, 392.0, 523.25]; // C4 · E4 · G4 · C5
  var DIFFS = {
    easy: { gapBase: 720, gapStep: 20, gapMin: 420, flashBase: 420, flashStep: 10, flashMin: 240, startLen: 1 },
    normal: { gapBase: 640, gapStep: 22, gapMin: 300, flashBase: 380, flashStep: 12, flashMin: 170, startLen: 1 },
    hard: { gapBase: 550, gapStep: 24, gapMin: 250, flashBase: 320, flashStep: 14, flashMin: 120, startLen: 1 }
  };

  var els = {
    grid: document.getElementById("grid"),
    level: document.getElementById("hud-level"),
    best: document.getElementById("hud-best"),
    status: document.getElementById("status"),
    mute: document.getElementById("btn-mute"),
    btnPause: document.getElementById("btn-pause"),
    overlayStart: document.getElementById("overlay-start"),
    overlayOver: document.getElementById("overlay-over"),
    overlayPause: document.getElementById("overlay-pause"),
    btnPlay: document.getElementById("btn-play"),
    btnRetry: document.getElementById("btn-retry"),
    btnResume: document.getElementById("btn-resume"),
    btnPauseNew: document.getElementById("btn-pause-new"),
    finalLevel: document.getElementById("final-level"),
    finalBest: document.getElementById("final-best"),
    diffBtns: Array.prototype.slice.call(document.querySelectorAll(".sm-diff__btn")),
    modeBtns: Array.prototype.slice.call(document.querySelectorAll(".sm-mode__btn"))
  };
  if (!els.grid) return;

  var sequence = [];
  var playerIndex = 0;
  var accepting = false;
  var achieved = 0;
  var newRecord = false;
  var diff = "normal";
  var mode = "classic";
  var best = Arcade.storage ? Arcade.storage.getNum(bestKey(), 0) : 0;
  var oldBest = Arcade.storage ? Arcade.storage.getNum(BEST_KEY, 0) : 0;
  if (oldBest && !Arcade.storage.getNum(bestKey(), 0)) Arcade.storage.set(bestKey(), oldBest);
  var paused = false;
  var timers = [];

  function later(fn, ms) { var id = setTimeout(fn, ms); timers.push(id); return id; }
  function clearTimers() { for (var i = 0; i < timers.length; i++) clearTimeout(timers[i]); timers = []; }

  function padEl(i) { return els.grid.querySelector('[data-pad="' + i + '"]'); }

  function updateHud() {
    els.level.textContent = sequence.length;
    els.best.textContent = best;
  }

  function setStatus(text) { els.status.textContent = text || "\u00a0"; }
  function lockGrid(locked) { els.grid.classList.toggle("is-locked", !!locked); }

  function tone(i) {
    if (typeof sound.tone === "function") sound.tone(FREQ[i], 0.28, "sine", 0.09);
  }

  function flash(i, dur) {
    var pad = padEl(i);
    if (!pad) return;
    pad.classList.add("is-lit");
    tone(i);
    later(function () { pad.classList.remove("is-lit"); }, dur);
  }

  function clearLit() {
    var pads = els.grid.querySelectorAll(".sm-pad");
    for (var i = 0; i < pads.length; i++) pads[i].classList.remove("is-lit");
  }

  // ---------------------------- Pause ----------------------------
  function pause() {
    if (paused) return;
    paused = true;
    clearTimers();
    els.btnPause.textContent = "▶ Seguir";
    els.overlayPause.classList.remove("sm-overlay--hidden");
  }

  function resume() {
    if (!paused) return;
    paused = false;
    els.btnPause.textContent = "⏸ Pausa";
    els.overlayPause.classList.add("sm-overlay--hidden");
    // If we were in the middle of a sequence, we need to handle resuming
    // For simplicity, just restart the round if we were in playSequence
    if (!accepting && sequence.length > 0) {
      // Restart the sequence playback
      playSequence();
    }
  }

  function playSequence() {
    if (paused) return;
    accepting = false;
    lockGrid(true);
    setStatus(mode === "inverse" ? "Mirá… ¡después repetí al revés!" : "Mirá y memorizá...");

    var cfg = DIFFS[diff] || DIFFS.normal;
    var gap = Math.max(cfg.gapMin, cfg.gapBase - sequence.length * cfg.gapStep);
    var flashDur = Math.max(cfg.flashMin, cfg.flashBase - sequence.length * cfg.flashStep);
    var i = 0;

    later(function step() {
      if (paused) return;
      if (i >= sequence.length) {
        accepting = true;
        playerIndex = 0;
        lockGrid(false);
        setStatus(mode === "inverse" ? "¡Tu turno! (al revés)" : "¡Tu turno!");
        return;
      }
      var pad = sequence[i];
      i++;
      flash(pad, flashDur);
      later(step, gap);
    }, 500);
  }

  function expectedPad() {
    if (mode === "inverse") return sequence[sequence.length - 1 - playerIndex];
    return sequence[playerIndex];
  }

  function nextRound() {
    sequence.push(Arcade.randInt(0, 3));
    updateHud();
    playSequence();
  }

  function start() {
    clearTimers();
    clearLit();
    sequence = [];
    playerIndex = 0;
    accepting = false;
    achieved = 0;
    newRecord = false;
    paused = false;
    els.overlayStart.classList.add("sm-overlay--hidden");
    els.overlayOver.classList.add("sm-overlay--hidden");
    els.overlayPause.classList.add("sm-overlay--hidden");
    els.btnPause.textContent = "⏸ Pausa";
    updateHud();
    if (typeof sound.unlock === "function") sound.unlock();
    nextRound();
  }

  function gameOver() {
    accepting = false;
    lockGrid(true);
    clearLit();
    if (typeof sound.over === "function") sound.over();
    if (Arcade.vibrate) Arcade.vibrate(60);

    var isRecord = newRecord;
    els.finalLevel.textContent = achieved;
    els.finalBest.textContent = isRecord ? "¡Nuevo récord!" : ("Récord: " + best);
    syncDiffBtns();
    syncModeBtns();
    els.overlayOver.classList.remove("sm-overlay--hidden");
  }

  function handlePress(i) {
    if (!accepting || paused) return;
    flash(i, 180);

    if (i === expectedPad()) {
      playerIndex++;
      if (playerIndex === sequence.length) {
        accepting = false;
        achieved = sequence.length;
        if (achieved > best) {
          best = achieved;
          newRecord = true;
          if (Arcade.storage) Arcade.storage.set(bestKey(), best);
        }
        updateHud();
        setStatus("¡Bien!");
        if (typeof sound.coin === "function") sound.coin();
        later(nextRound, 850);
      }
    } else {
      if (typeof sound.hit === "function") sound.hit();
      gameOver();
    }
  }

  // ------------------------------ Input ------------------------------
  els.grid.addEventListener("pointerdown", function (e) {
    var pad = e.target.closest ? e.target.closest(".sm-pad") : null;
    if (!pad) return;
    e.preventDefault();
    handlePress(parseInt(pad.getAttribute("data-pad"), 10));
  });

  document.addEventListener("keydown", function (e) {
    if (e.repeat) return;
    var map = { "1": 0, "2": 1, "3": 2, "4": 3 };
    if (Object.prototype.hasOwnProperty.call(map, e.key)) {
      e.preventDefault();
      handlePress(map[e.key]);
    }
  });

  els.btnPlay.addEventListener("click", start);
  els.btnRetry.addEventListener("click", start);

  function syncDiffBtns() {
    els.diffBtns.forEach(function (o) { o.classList.toggle("is-active", o.getAttribute("data-diff") === diff); });
  }
  function syncModeBtns() {
    els.modeBtns.forEach(function (o) { o.classList.toggle("is-active", o.getAttribute("data-mode") === mode); });
  }
  els.diffBtns.forEach(function (b) {
    b.addEventListener("click", function () {
      diff = b.getAttribute("data-diff");
      syncDiffBtns();
      if (Arcade.storage) best = Arcade.storage.getNum(bestKey(), 0);
      updateHud();
    });
  });
  els.modeBtns.forEach(function (b) {
    b.addEventListener("click", function () {
      mode = b.getAttribute("data-mode");
      syncModeBtns();
      if (Arcade.storage) best = Arcade.storage.getNum(bestKey(), 0);
      updateHud();
    });
  });

  function syncMute() {
    els.mute.textContent = "Sonido: " + (typeof sound.isMuted === "function" && sound.isMuted() ? "OFF" : "ON");
  }
  els.mute.addEventListener("click", function () {
    if (typeof sound.toggle === "function") sound.toggle();
    syncMute();
  });

  // Pause
  els.btnPause.addEventListener("click", function () { if (paused) resume(); else pause(); });
  els.btnResume.addEventListener("click", resume);
  els.btnPauseNew.addEventListener("click", function () { paused = false; start(); });
  document.addEventListener("visibilitychange", function () {
    if (document.hidden && !paused &&
        els.overlayStart.classList.contains("sm-overlay--hidden") &&
        els.overlayOver.classList.contains("sm-overlay--hidden")) pause();
  });

  // ------------------------------- Init ------------------------------
  updateHud();
  syncMute();
  setStatus("");
})();
