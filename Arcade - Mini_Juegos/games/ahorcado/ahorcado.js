/* =====================================================================
   AHORCADO · Mini Juegos
   ---------------------------------------------------------------------
   Modos: 1 Jugador (palabras al azar, racha) y 2 Jugadores (uno escribe
   la palabra secreta y el otro adivina).
   Dificultad: Fácil (3-5 letras, con pista), Normal (6-7, con pista),
   Difícil (8+ letras, sin pista). Fallos máximos por dificultad.
   ===================================================================== */
(function () {
  "use strict";

  var A = window.Arcade || {};
  var sound = A.sound || {};

  function sfx(name) {
    if (typeof sound[name] === "function") { try { sound[name](); } catch (e) {} }
  }
  function vibrate(ms) {
    if (typeof A.vibrate === "function") { try { A.vibrate(ms); } catch (e) {} }
  }
  function pick(arr) {
    if (typeof A.pick === "function") return A.pick(arr);
    return arr[Math.floor(Math.random() * arr.length)];
  }

  var DIFFS = {
    easy:   { name: "Fácil",   mistakes: 8, hint: true },
    normal: { name: "Normal",  mistakes: 6, hint: true },
    hard:   { name: "Difícil", mistakes: 5, hint: false }
  };

  var MODES = {
    solo: { name: "1 Jugador",   desc: "Adiviná palabras al azar y encadená la racha más larga que puedas." },
    p2:   { name: "2 Jugadores", desc: "El Jugador 1 escribe una palabra secreta y el Jugador 2 intenta adivinarla." }
  };

  var WORDS = {
    easy: [
      { w: "SOL", cat: "Naturaleza" }, { w: "LUNA", cat: "Naturaleza" }, { w: "MAR", cat: "Naturaleza" },
      { w: "RIO", cat: "Naturaleza" }, { w: "FLOR", cat: "Naturaleza" }, { w: "NUBE", cat: "Naturaleza" },
      { w: "HOJA", cat: "Naturaleza" }, { w: "ARBOL", cat: "Naturaleza" },
      { w: "GATO", cat: "Animales" }, { w: "PERRO", cat: "Animales" }, { w: "LOBO", cat: "Animales" },
      { w: "PATO", cat: "Animales" }, { w: "OSO", cat: "Animales" }, { w: "RANA", cat: "Animales" },
      { w: "PEZ", cat: "Animales" }, { w: "TIGRE", cat: "Animales" }, { w: "ZORRO", cat: "Animales" },
      { w: "LORO", cat: "Animales" }, { w: "ABEJA", cat: "Animales" }, { w: "VACA", cat: "Animales" },
      { w: "OVEJA", cat: "Animales" },
      { w: "MESA", cat: "Objetos" }, { w: "SILLA", cat: "Objetos" }, { w: "LLAVE", cat: "Objetos" },
      { w: "LIBRO", cat: "Objetos" }, { w: "RELOJ", cat: "Objetos" }, { w: "MAPA", cat: "Objetos" },
      { w: "LATA", cat: "Objetos" }, { w: "VASO", cat: "Objetos" }, { w: "CAMA", cat: "Objetos" },
      { w: "TREN", cat: "Transporte" }, { w: "MOTO", cat: "Transporte" }, { w: "BICI", cat: "Transporte" },
      { w: "CASA", cat: "Lugares" }, { w: "PLAYA", cat: "Lugares" }, { w: "CINE", cat: "Lugares" },
      { w: "CALLE", cat: "Lugares" }, { w: "PARQUE", cat: "Lugares" },
      { w: "PAN", cat: "Comida" }, { w: "UVA", cat: "Comida" }, { w: "PERA", cat: "Comida" },
      { w: "MORA", cat: "Comida" }, { w: "KIWI", cat: "Comida" }, { w: "LIMON", cat: "Comida" },
      { w: "COCO", cat: "Comida" }, { w: "QUESO", cat: "Comida" }, { w: "ARROZ", cat: "Comida" },
      { w: "AZUL", cat: "Colores" }, { w: "ROJO", cat: "Colores" }, { w: "VERDE", cat: "Colores" },
      { w: "AMARILLO", cat: "Colores" }, { w: "NEGRO", cat: "Colores" },
      { w: "NIÑO", cat: "Personas" }, { w: "OJO", cat: "Personas" }, { w: "MANO", cat: "Personas" },
      { w: "PIE", cat: "Personas" }, { w: "DEDO", cat: "Personas" }, { w: "BOCA", cat: "Personas" },
      { w: "NARIZ", cat: "Personas" }
    ],
    normal: [
      { w: "CABALLO", cat: "Animales" }, { w: "TORTUGA", cat: "Animales" }, { w: "DELFIN", cat: "Animales" },
      { w: "CONEJO", cat: "Animales" }, { w: "JIRAFA", cat: "Animales" }, { w: "LEOPARDO", cat: "Animales" },
      { w: "GALLINA", cat: "Animales" }, { w: "PANTERA", cat: "Animales" },
      { w: "PAYASO", cat: "Personas" }, { w: "PIRATA", cat: "Personas" }, { w: "FAMILIA", cat: "Personas" },
      { w: "AMIGOS", cat: "Personas" }, { w: "DOCTOR", cat: "Personas" }, { w: "MAESTRO", cat: "Personas" },
      { w: "NARANJA", cat: "Comida" }, { w: "PLATANO", cat: "Comida" }, { w: "SANDIA", cat: "Comida" },
      { w: "CEREZA", cat: "Comida" }, { w: "GALLETA", cat: "Comida" }, { w: "TOMATE", cat: "Comida" },
      { w: "PIMIENTO", cat: "Comida" }, { w: "CEBOLLA", cat: "Comida" }, { w: "PATATA", cat: "Comida" },
      { w: "ESCUELA", cat: "Lugares" }, { w: "CIUDAD", cat: "Lugares" }, { w: "CAMINO", cat: "Lugares" },
      { w: "JARDIN", cat: "Lugares" }, { w: "COCINA", cat: "Lugares" }, { w: "CUARTO", cat: "Lugares" },
      { w: "MERCADO", cat: "Lugares" }, { w: "OFICINA", cat: "Lugares" },
      { w: "VENTANA", cat: "Objetos" }, { w: "BOTELLA", cat: "Objetos" }, { w: "PELOTA", cat: "Objetos" },
      { w: "MUÑECA", cat: "Objetos" }, { w: "ZAPATO", cat: "Objetos" }, { w: "CORTINA", cat: "Objetos" },
      { w: "MALETA", cat: "Objetos" }, { w: "MANTEL", cat: "Objetos" }, { w: "CUCHILLO", cat: "Objetos" },
      { w: "VERANO", cat: "Naturaleza" }, { w: "PLANETA", cat: "Naturaleza" }, { w: "MONTAÑA", cat: "Naturaleza" },
      { w: "LAGUNA", cat: "Naturaleza" }, { w: "DESIERTO", cat: "Naturaleza" },
      { w: "TELEFONO", cat: "Objetos" }, { w: "CAMION", cat: "Transporte" }
    ],
    hard: [
      { w: "ELEFANTE", cat: "Animales" }, { w: "MARIPOSA", cat: "Animales" }, { w: "DINOSAURIO", cat: "Animales" },
      { w: "MURCIELAGO", cat: "Animales" }, { w: "HIPOPOTAMO", cat: "Animales" }, { w: "CANGURO", cat: "Animales" },
      { w: "ESCORPION", cat: "Animales" }, { w: "CROCODILO", cat: "Animales" },
      { w: "GUITARRA", cat: "Objetos" }, { w: "BICICLETA", cat: "Objetos" }, { w: "TELESCOPIO", cat: "Objetos" },
      { w: "COMPUTADORA", cat: "Objetos" }, { w: "ORQUESTA", cat: "Objetos" }, { w: "IMPRESORA", cat: "Objetos" },
      { w: "CALCULADORA", cat: "Objetos" }, { w: "PARLANTE", cat: "Objetos" },
      { w: "INVIERNO", cat: "Naturaleza" }, { w: "ESTRELLA", cat: "Naturaleza" }, { w: "UNIVERSO", cat: "Naturaleza" },
      { w: "ATMOSFERA", cat: "Naturaleza" },
      { w: "PROFESOR", cat: "Personas" }, { w: "ASTRONAUTA", cat: "Personas" }, { w: "ARQUITECTO", cat: "Personas" },
      { w: "CARPINTERO", cat: "Personas" }, { w: "INGENIERO", cat: "Personas" },
      { w: "CHOCOLATE", cat: "Comida" }, { w: "ESPAGUETI", cat: "Comida" },
      { w: "PANADERIA", cat: "Lugares" }, { w: "BIBLIOTECA", cat: "Lugares" }, { w: "HOSPITAL", cat: "Lugares" },
      { w: "ESTACION", cat: "Lugares" },
      { w: "HELICOPTERO", cat: "Transporte" }, { w: "AUTOBUS", cat: "Transporte" }, { w: "AVIONETA", cat: "Transporte" },
      { w: "REFRIGERADOR", cat: "Objetos" }, { w: "MICROONDAS", cat: "Objetos" }, { w: "ASPIRADORA", cat: "Objetos" }
    ]
  };

  var LETTERS = "ABCDEFGHIJKLMNÑOPQRSTUVWXYZ".split("");
  var used = { easy: [], normal: [], hard: [] };

  var els = {};
  var mode = "solo";
  var diff = "easy";
  var word = "";
  var category = "";
  var tiles = [];
  var guessed = {};
  var errors = 0;
  var over = true;
  var paused = false;
  var streak = 0;
  function bestKey() { return "ahorcado_best_" + diff; }
  var oldBest = A.storage ? A.storage.getNum("ahorcado_best", 0) : 0;
  var best = A.storage ? A.storage.getNum(bestKey(), oldBest) : 0;
  if (oldBest && !A.storage.getNum(bestKey(), 0)) A.storage.set(bestKey(), oldBest);

  // ------------------------------- Setup -----------------------------
  function cache() {
    els.kb = document.getElementById("kb");
    els.word = document.getElementById("word");
    els.figure = document.querySelector(".ah-figure");
    els.hudStreak = document.getElementById("hud-streak");
    els.hudBest = document.getElementById("hud-best");
    els.hudErrors = document.getElementById("hud-errors");
    els.hudCat = document.getElementById("hud-cat");
    els.statStreak = document.getElementById("stat-streak");
    els.statBest = document.getElementById("stat-best");
    els.btnMute = document.getElementById("btn-mute");
    els.btnNew = document.getElementById("btn-new");
    els.btnPlay = document.getElementById("btn-play");
    els.btnRetry = document.getElementById("btn-retry");
    els.btnPause = document.getElementById("btn-pause");
    els.btnResume = document.getElementById("btn-resume");
    els.btnPauseNew = document.getElementById("btn-pause-new");
    els.overlayStart = document.getElementById("overlay-start");
    els.overlayOver = document.getElementById("overlay-over");
    els.overlayPause = document.getElementById("overlay-pause");
    els.secretWrap = document.getElementById("secret-wrap");
    els.secretInput = document.getElementById("secret-input");
    els.overKicker = document.getElementById("over-kicker");
    els.overTitle = document.getElementById("over-title");
    els.overWord = document.getElementById("over-word");
    els.overText = document.getElementById("over-text");
    els.overBest = document.getElementById("over-best");
  }

  function buildKeyboard() {
    els.kb.innerHTML = "";
    for (var i = 0; i < LETTERS.length; i++) {
      var k = LETTERS[i];
      var b = document.createElement("button");
      b.type = "button";
      b.className = "ah-key";
      b.setAttribute("data-k", k);
      b.textContent = k;
      b.addEventListener("click", (function (letter) {
        return function () { guess(letter); };
      })(k));
      els.kb.appendChild(b);
    }
  }

  function keyFor(k) {
    return els.kb.querySelector('.ah-key[data-k="' + k + '"]');
  }

  // ------------------------------ Syncing ----------------------------
  function syncModeBtns() {
    var btns = document.querySelectorAll(".ah-mode__btn");
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.toggle("is-active", btns[i].getAttribute("data-mode") === mode);
    }
    els.secretWrap.hidden = (mode !== "p2");
  }

  function syncDiffBtns() {
    var btns = document.querySelectorAll(".ah-diff__btn");
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.toggle("is-active", btns[i].getAttribute("data-diff") === diff);
    }
  }

  function syncModeDesc() {
    var descs = document.querySelectorAll(".ah-mode-desc");
    for (var i = 0; i < descs.length; i++) descs[i].textContent = MODES[mode].desc;
  }

  function syncMute() {
    var muted = typeof sound.isMuted === "function" ? sound.isMuted() : false;
    els.btnMute.textContent = "Sonido: " + (muted ? "OFF" : "ON");
  }

  function syncHud() {
    els.hudStreak.textContent = streak;
    els.hudBest.textContent = best;
    els.hudErrors.textContent = errors + "/" + DIFFS[diff].mistakes;
    var showCat = category && DIFFS[diff].hint && mode === "solo";
    els.hudCat.textContent = showCat ? category : "";
    els.statStreak.style.display = mode === "solo" ? "" : "none";
    els.statBest.style.display = mode === "solo" ? "" : "none";
  }

  function updateFigure(isLost) {
    var parts = els.figure.querySelectorAll(".ah-part");
    for (var i = 0; i < parts.length; i++) {
      var n = parseInt(parts[i].getAttribute("data-part"), 10);
      parts[i].classList.toggle("is-on", n <= errors);
    }
    els.figure.classList.toggle("is-lost", !!isLost);
  }

  // ---------------------------- Overlays -----------------------------
  function hideOverlays() {
    els.overlayStart.classList.add("ah-overlay--hidden");
    els.overlayOver.classList.add("ah-overlay--hidden");
    els.overlayPause.classList.add("ah-overlay--hidden");
  }

  function showStart() {
    over = true;
    paused = false;
    if (els.btnPause) els.btnPause.style.display = "none";
    hideOverlays();
    els.overlayStart.classList.remove("ah-overlay--hidden");
  }

  function showOver(won) {
    over = true;
    paused = false;
    if (els.btnPause) els.btnPause.style.display = "none";
    els.overKicker.textContent = won ? "¡Ganaste!" : "¡Perdiste!";
    els.overKicker.classList.toggle("is-win", won);
    els.overKicker.classList.toggle("is-lose", !won);
    if (mode === "p2") {
      els.overTitle.textContent = won ? "¡Adivinó el Jugador 2!" : "¡Ganó el Jugador 1!";
      els.overText.textContent = won ? "Descubrió la palabra secreta. ¡Bien ahí!" : "Se agotaron los intentos.";
      els.overBest.textContent = "";
    } else {
      els.overTitle.textContent = won ? "¡Palabra adivinada!" : "Se completó el dibujo";
      els.overText.textContent = won ? "Buen ojo. ¡Seguí sumando racha!" : "La próxima sale.";
      els.overBest.textContent = "Récord de racha: " + best;
    }
    els.overWord.textContent = word;
    hideOverlays();
    els.overlayOver.classList.remove("ah-overlay--hidden");
  }

  // ------------------------------ Words -------------------------------
  function pickWord(d) {
    var list = WORDS[d];
    var recent = used[d] || [];
    var cand = [];
    for (var i = 0; i < list.length; i++) {
      if (recent.indexOf(list[i].w) === -1) cand.push(list[i]);
    }
    if (cand.length === 0) {
      cand = list.slice();
      recent = [];
    }
    var entry = pick(cand);
    recent.push(entry.w);
    var limit = Math.min(12, list.length - 1);
    if (recent.length > limit) recent.shift();
    used[d] = recent;
    return entry;
  }

  // ------------------------------ Flow -------------------------------
  function startWord(w, cat) {
    word = w;
    category = cat || "";
    tiles = [];
    guessed = {};
    errors = 0;
    over = false;
    paused = false;

    els.word.innerHTML = "";
    els.word.classList.remove("is-lost");
    for (var i = 0; i < word.length; i++) {
      var t = document.createElement("span");
      t.className = "ah-letter";
      t.setAttribute("data-k", word[i]);
      els.word.appendChild(t);
      tiles.push(t);
    }

    var keys = els.kb.querySelectorAll(".ah-key");
    for (var j = 0; j < keys.length; j++) {
      keys[j].disabled = false;
      keys[j].classList.remove("is-hit", "is-miss");
    }

    updateFigure(false);
    syncHud();
    hideOverlays();
    if (els.btnPause) els.btnPause.style.display = "";
  }

  function startFromStart() {
    if (mode === "p2") {
      var clean = (els.secretInput.value || "").toUpperCase().replace(/[^A-ZÑ]/g, "");
      if (clean.length < 3) {
        if (typeof A.toast === "function") A.toast("Escribí una palabra de al menos 3 letras");
        return;
      }
      els.secretInput.value = "";
      startWord(clean, "");
    } else {
      var eSolo = pickWord(diff);
      startWord(eSolo.w, eSolo.cat);
    }
  }

  function startSolo() {
    var eSolo2 = pickWord(diff);
    startWord(eSolo2.w, eSolo2.cat);
  }

  function onRetry() {
    if (mode === "p2") showStart();
    else startSolo();
  }

  function revealLetter(k) {
    for (var i = 0; i < tiles.length; i++) {
      if (tiles[i].getAttribute("data-k") === k) {
        tiles[i].textContent = k;
        tiles[i].classList.add("is-on");
      }
    }
  }

  function allRevealed() {
    for (var i = 0; i < tiles.length; i++) {
      if (!tiles[i].classList.contains("is-on")) return false;
    }
    return true;
  }

  function guess(letter) {
    if (over || paused) return;
    if (guessed[letter]) return;
    guessed[letter] = true;

    var key = keyFor(letter);
    if (word.indexOf(letter) !== -1) {
      revealLetter(letter);
      if (key) key.classList.add("is-hit");
      sfx("coin");
      if (allRevealed()) win();
    } else {
      errors++;
      if (key) key.classList.add("is-miss");
      sfx("hit");
      vibrate(60);
      updateFigure(false);
      syncHud();
      if (errors >= DIFFS[diff].mistakes) lose();
    }
  }

  function win() {
    over = true;
    if (mode === "solo") {
      streak++;
      if (streak > best) {
        best = streak;
        if (A.storage) A.storage.set(bestKey(), best);
      }
    }
    sfx("win");
    vibrate(40);
    syncHud();
    showOver(true);
  }

  function lose() {
    over = true;
    if (mode === "solo") streak = 0;
    els.word.classList.add("is-lost");
    for (var i = 0; i < tiles.length; i++) {
      tiles[i].textContent = tiles[i].getAttribute("data-k");
      tiles[i].classList.add("is-on");
    }
    updateFigure(true);
    sfx("over");
    vibrate([0, 40, 60, 40]);
    syncHud();
    showOver(false);
  }

  function pause() {
    if (over || paused) return;
    paused = true;
    hideOverlays();
    els.overlayPause.classList.remove("ah-overlay--hidden");
    syncModeBtns();
    syncDiffBtns();
    syncModeDesc();
  }

  function resume() {
    paused = false;
    els.overlayPause.classList.add("ah-overlay--hidden");
  }

  // ----------------------------- Handlers ----------------------------
  function onModeClick(btn) {
    var m = btn.getAttribute("data-mode");
    if (m === mode) return;
    mode = m;
    syncModeBtns();
    syncModeDesc();
    syncHud();
    sfx("blip");
    if (mode === "p2") {
      paused = false;
      over = true;
      if (els.btnPause) els.btnPause.style.display = "none";
      hideOverlays();
      els.overlayStart.classList.remove("ah-overlay--hidden");
    } else if (A.storage) {
      best = A.storage.getNum(bestKey(), 0);
      syncHud();
    }
  }

  function onDiffClick(btn) {
    var d = btn.getAttribute("data-diff");
    if (d === diff) return;
    diff = d;
    syncDiffBtns();
    sfx("blip");
    if (!over) {
      syncHud();
      updateFigure(false);
    }
    if (mode === "solo" && A.storage) {
      best = A.storage.getNum(bestKey(), 0);
      syncHud();
    }
  }

  // ------------------------------- Init ------------------------------
  function init() {
    cache();
    buildKeyboard();

    var modeBtns = document.querySelectorAll(".ah-mode__btn");
    for (var i = 0; i < modeBtns.length; i++) {
      modeBtns[i].addEventListener("click", (function (b) {
        return function () { onModeClick(b); };
      })(modeBtns[i]));
    }

    var diffBtns = document.querySelectorAll(".ah-diff__btn");
    for (var j = 0; j < diffBtns.length; j++) {
      diffBtns[j].addEventListener("click", (function (b) {
        return function () { onDiffClick(b); };
      })(diffBtns[j]));
    }

    els.btnPlay.addEventListener("click", startFromStart);
    els.btnRetry.addEventListener("click", onRetry);
    els.btnNew.addEventListener("click", onRetry);
    els.btnPause.addEventListener("click", pause);
    els.btnResume.addEventListener("click", resume);
    els.btnPauseNew.addEventListener("click", onRetry);
    els.btnMute.addEventListener("click", function () {
      if (typeof sound.toggle === "function") sound.toggle();
      syncMute();
    });

    document.addEventListener("keydown", function (ev) {
      if (ev.target && ev.target.id === "secret-input") {
        if (ev.key === "Enter") startFromStart();
        return;
      }
      if (over || paused) return;
      if (/^[a-zA-ZñÑ]$/.test(ev.key)) guess(ev.key.toUpperCase());
    });

    syncModeBtns();
    syncDiffBtns();
    syncModeDesc();
    syncMute();
    els.secretWrap.hidden = (mode !== "p2");
    syncHud();
    showStart();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
