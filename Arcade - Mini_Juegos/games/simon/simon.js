/* =====================================================================
   SIMÓN DICE — repetí la secuencia de colores
   Usa Arcade.sound (tonos) y Arcade.storage (récord).
   ===================================================================== */
(function () {
  "use strict";

  var Arcade = window.Arcade || {};
  var sound = Arcade.sound || {};

  var BEST_KEY = "simon_best";
  var FREQ = [261.63, 329.63, 392.0, 523.25]; // C4 · E4 · G4 · C5

  var els = {
    grid: document.getElementById("grid"),
    level: document.getElementById("hud-level"),
    best: document.getElementById("hud-best"),
    status: document.getElementById("status"),
    mute: document.getElementById("btn-mute"),
    overlayStart: document.getElementById("overlay-start"),
    overlayOver: document.getElementById("overlay-over"),
    btnPlay: document.getElementById("btn-play"),
    btnRetry: document.getElementById("btn-retry"),
    finalLevel: document.getElementById("final-level"),
    finalBest: document.getElementById("final-best")
  };
  if (!els.grid) return;

  var sequence = [];
  var playerIndex = 0;
  var accepting = false;
  var achieved = 0;
  var newRecord = false;
  var best = Arcade.storage ? Arcade.storage.getNum(BEST_KEY, 0) : 0;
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

  function playSequence() {
    accepting = false;
    lockGrid(true);
    setStatus("Mirá y memorizá...");

    var gap = Math.max(300, 640 - sequence.length * 22);
    var flashDur = Math.max(170, 380 - sequence.length * 12);
    var i = 0;

    later(function step() {
      if (i >= sequence.length) {
        accepting = true;
        playerIndex = 0;
        lockGrid(false);
        setStatus("¡Tu turno!");
        return;
      }
      var pad = sequence[i];
      i++;
      flash(pad, flashDur);
      later(step, gap);
    }, 500);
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
    els.overlayStart.classList.add("sm-overlay--hidden");
    els.overlayOver.classList.add("sm-overlay--hidden");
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
    els.overlayOver.classList.remove("sm-overlay--hidden");
  }

  function handlePress(i) {
    if (!accepting) return;
    flash(i, 180);

    if (i === sequence[playerIndex]) {
      playerIndex++;
      if (playerIndex === sequence.length) {
        accepting = false;
        achieved = sequence.length;
        if (achieved > best) {
          best = achieved;
          newRecord = true;
          if (Arcade.storage) Arcade.storage.set(BEST_KEY, best);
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

  function syncMute() {
    els.mute.textContent = "Sonido: " + (typeof sound.isMuted === "function" && sound.isMuted() ? "OFF" : "ON");
  }
  els.mute.addEventListener("click", function () {
    if (typeof sound.toggle === "function") sound.toggle();
    syncMute();
  });

  // ------------------------------- Init ------------------------------
  updateHud();
  syncMute();
  setStatus("");
})();
