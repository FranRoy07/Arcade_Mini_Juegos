/* =====================================================================
   ATRAPA AL TOPO — reflejos en 30 s
   Topos normales (+1), dorados (+3) y bombas (-1 vida). 3 vidas.
   Dificultad progresiva. Récord local.
   ===================================================================== */
(function () {
  "use strict";

  var A = window.Arcade || {};
  var clamp = A.clamp || function (v, a, b) { return v < a ? a : (v > b ? b : v); };
  var S = A.sound || { coin: function () {}, hit: function () {}, power: function () {}, over: function () {}, blip: function () {}, ensure: function () {}, unlock: function () {}, isMuted: function () { return false; }, toggle: function () { return false; } };
  var vibrate = A.vibrate || function () {};
  var storage = A.storage || { getNum: function (k, d) { return Number(localStorage.getItem(k) || d); }, set: function (k, v) { localStorage.setItem(k, v); } };

  var TOTAL_TIME = 30;
  var START_LIVES = 3;
  var COMBO_WINDOW = 1.8; // segundos para mantener la racha
  var TIME_MAX = 60;      // tope de tiempo acumulado
  var TIME_CHANCE = 0.07; // probabilidad de burbuja de tiempo

  var els = {
    score: document.getElementById("hud-score"),
    best: document.getElementById("hud-best"),
    time: document.getElementById("hud-time"),
    lives: document.getElementById("hud-lives"),
    combo: document.getElementById("hud-combo"),
    comboMult: document.getElementById("hud-combo-mult"),
    board: document.getElementById("board"),
    holes: Array.prototype.slice.call(document.querySelectorAll(".at-hole")),
    overlayStart: document.getElementById("overlay-start"),
    overlayOver: document.getElementById("overlay-over"),
    overlayPause: document.getElementById("overlay-pause"),
    overKicker: document.getElementById("over-kicker"),
    finalScore: document.getElementById("final-score"),
    finalBest: document.getElementById("final-best"),
    btnPlay: document.getElementById("btn-play"),
    btnRetry: document.getElementById("btn-retry"),
    btnPause: document.getElementById("btn-pause"),
    btnResume: document.getElementById("btn-resume"),
    btnPauseNew: document.getElementById("btn-pause-new"),
    mute: document.getElementById("btn-mute")
  };

  var state = "menu"; // menu | playing | over
  var paused = false;
  var score = 0, lives = START_LIVES, timeLeft = TOTAL_TIME, combo = 0, spawnTimer, clockTimer, comboTimer = 0, lastMult = 1;
  var active = []; // {i, type, el, timer}
  var best = storage.getNum("atrapa_best", 0);
  var progress = 0; // 0..1 avance de dificultad

  function multiplier() { return clamp(1 + Math.floor(combo / 5), 1, 5); }

  function flashTime() {
    if (!els.time) return;
    els.time.classList.remove("is-gain");
    void els.time.offsetWidth;
    els.time.classList.add("is-gain");
  }

  function updateHud() {
    els.score.textContent = String(score);
    els.best.textContent = String(best);
    els.time.textContent = String(Math.max(0, Math.ceil(timeLeft)));
    var html = "";
    for (var i = 0; i < START_LIVES; i++) html += '<span class="at-heart' + (i < lives ? " is-on" : "") + '">&#9829;</span>';
    els.lives.innerHTML = html;

    if (els.combo) {
      var m = multiplier();
      if (els.comboMult) els.comboMult.textContent = "x" + m;
      if (m > 1) {
        els.combo.hidden = false;
        if (m !== lastMult) {
          els.combo.classList.remove("at-combo--pop");
          void els.combo.offsetWidth;
          els.combo.classList.add("at-combo--pop");
        }
      } else {
        els.combo.hidden = true;
      }
      lastMult = m;
    }
  }

  function start() {
    S.ensure(); S.unlock();
    // If resuming from pause, don't reset state
    if (!paused) {
      stopTimers();
      score = 0; lives = START_LIVES; timeLeft = TOTAL_TIME; combo = 0; progress = 0;
      comboTimer = 0; lastMult = 1;
      active = [];
      clearHoles();
    }
    state = "playing";
    els.overlayStart.classList.add("at-overlay--hidden");
    els.overlayOver.classList.add("at-overlay--hidden");
    els.overlayPause.classList.add("at-overlay--hidden");
    updateHud();

    clockTimer = setInterval(function () {
      timeLeft -= 0.1;
      progress = clamp(1 - timeLeft / TOTAL_TIME, 0, 1);
      if (comboTimer > 0) {
        comboTimer -= 0.1;
        if (comboTimer <= 0) { combo = 0; }
      }
      updateHud();
      if (timeLeft <= 0) endGame("time");
    }, 100);

    scheduleSpawn(600);
  }

  function stopTimers() {
    if (spawnTimer) { clearTimeout(spawnTimer); spawnTimer = null; }
    if (clockTimer) { clearInterval(clockTimer); clockTimer = null; }
    active.forEach(function (m) { if (m.timer) clearTimeout(m.timer); });
  }

  function pause() {
    if (state !== "playing" || paused) return;
    paused = true;
    stopTimers();
    var pauseText = document.querySelector("#overlay-pause .at-overlay__text");
    if (pauseText) pauseText.textContent = "Los topos esperan. Tenés " + Math.ceil(timeLeft) + "s y " + lives + " vidas.";
    els.btnPause.textContent = "▶ Seguir";
    els.overlayPause.classList.remove("at-overlay--hidden");
  }

  function resume() {
    if (state !== "playing" || !paused) return;
    paused = false;
    els.btnPause.textContent = "⏸ Pausa";
    els.overlayPause.classList.add("at-overlay--hidden");
    start();
  }

  function scheduleSpawn(delay) {
    if (spawnTimer) clearTimeout(spawnTimer);
    spawnTimer = setTimeout(spawn, delay);
  }

  function spawn() {
    if (state !== "playing" || paused) return;

    var emptyHoles = [];
    for (var i = 0; i < 9; i++) {
      if (!active.some(function (m) { return m.i === i; })) emptyHoles.push(i);
    }

    var maxSimul = 1 + Math.floor(progress * 2.5); // hasta 3 a la vez
    var canSpawn = emptyHoles.length && active.length < maxSimul;

    if (canSpawn) {
      var i = emptyHoles[Math.floor(Math.random() * emptyHoles.length)];
      var r = Math.random();
      var type = "normal";
      var bonus = 0;
      var bombChance = 0.12 + progress * 0.16;
      var goldChance = 0.12;
      if (r < bombChance) type = "bomb";
      else if (r < bombChance + goldChance) type = "gold";
      else if (r < bombChance + goldChance + TIME_CHANCE) {
        type = "time";
        bonus = Math.random() < 0.5 ? 5 : 10;
      }
      showMole(i, type, bonus);
    }

    // siguiente aparición más rápida con el tiempo
    var base = 780 - progress * 430;
    var jitter = base * 0.35;
    scheduleSpawn(base + (Math.random() * jitter - jitter / 2));
  }

  function showMole(i, type, bonus) {
    var el = els.holes[i].querySelector(".at-mole");
    var duration = (type === "gold" ? 620 : (type === "time" ? 1050 : 900)) - progress * 300;
    duration = Math.max(type === "time" ? 520 : 320, duration);

    el.className = "at-mole is-up at-" + type;
    el.textContent = type === "bomb" ? "!" : (type === "gold" ? "★" : (type === "time" ? "+" + bonus + "s" : ""));

    var record = { i: i, type: type, bonus: bonus || 0, el: el, timer: null };
    record.timer = setTimeout(function () {
      // se esconde sin ser golpeado
      hideMole(record);
      if (type === "normal") { combo = 0; comboTimer = 0; }
    }, duration);

    active.push(record);
  }

  function hideMole(record) {
    record.el.className = "at-mole";
    record.el.textContent = "";
    if (record.timer) clearTimeout(record.timer);
    active = active.filter(function (m) { return m !== record; });
  }

  function hitHole(i) {
    if (state !== "playing" || paused) return;
    var idx = -1;
    for (var k = 0; k < active.length; k++) if (active[k].i === i) { idx = k; break; }
    if (idx < 0) { S.blip(); return; }

    var record = active[idx];
    var type = record.type;

    if (type === "bomb") {
      hideMole(record);
      lives -= 1;
      combo = 0; comboTimer = 0;
      S.hit();
      vibrate(60);
      els.holes[i].classList.add("is-hit");
      setTimeout(function () { els.holes[i].classList.remove("is-hit"); }, 180);
      updateHud();
      if (lives <= 0) endGame("lives");
      return;
    }

    if (type === "time") {
      timeLeft = Math.min(TIME_MAX, timeLeft + record.bonus);
      progress = clamp(1 - timeLeft / TOTAL_TIME, 0, 1);
      record.el.classList.add("is-hit");
      hideMole(record);
      S.power();
      vibrate(30);
      flashTime();
      updateHud();
      return;
    }

    combo += 1;
    comboTimer = COMBO_WINDOW;
    var base = type === "gold" ? 3 : 1;
    score += base * multiplier();
    type === "gold" ? S.power() : S.coin();
    record.el.classList.add("is-hit");
    hideMole(record);
    updateHud();
  }

  function clearHoles() {
    els.holes.forEach(function (h) {
      var m = h.querySelector(".at-mole");
      m.className = "at-mole"; m.textContent = "";
      h.classList.remove("is-hit");
    });
  }

  function endGame(reason) {
    if (state === "over") return;
    state = "over";
    stopTimers();
    active.forEach(function (m) { m.el.className = "at-mole"; m.el.textContent = ""; });
    active = [];
    S.over();

    var rec = score > best;
    if (rec) { best = score; storage.set("atrapa_best", best); }
    els.overKicker.textContent = reason === "lives" ? "¡Te quedaste sin vidas!" : "¡Se acabó el tiempo!";
    els.finalScore.textContent = String(score);
    els.finalBest.textContent = rec ? "¡Nuevo récord!" : "Récord: " + best;
    updateHud();
    els.overlayOver.classList.remove("at-overlay--hidden");
  }

  els.holes.forEach(function (h) {
    h.addEventListener("pointerdown", function (e) { e.preventDefault(); hitHole(Number(h.getAttribute("data-i"))); });
  });

  els.btnPlay.addEventListener("click", start);
  els.btnRetry.addEventListener("click", function () { paused = false; start(); });
  els.btnPause.addEventListener("click", function () { if (paused) resume(); else pause(); });
  els.btnResume.addEventListener("click", resume);
  els.btnPauseNew.addEventListener("click", function () { paused = false; start(); });

  els.mute.textContent = "Sonido: " + (S.isMuted() ? "OFF" : "ON");
  els.mute.addEventListener("click", function () {
    var m = S.toggle();
    els.mute.textContent = "Sonido: " + (m ? "OFF" : "ON");
    if (!m) { S.ensure(); S.unlock(); }
  });
  document.addEventListener("visibilitychange", function () { if (document.hidden) pause(); });

  updateHud();
})();
