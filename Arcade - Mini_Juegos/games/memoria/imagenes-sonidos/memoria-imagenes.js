/* =====================================================================
   Memoria · Imágenes y Sonidos
   8 pares, 30s, movimientos. Conserva los sonidos e imágenes originales.
   ===================================================================== */
(function () {
  "use strict";

  var PAIRS = 8;
  var TOTAL_TIME = 30;

  var els = {
    board: document.getElementById("board"),
    timer: document.getElementById("timer"),
    moves: document.getElementById("moves"),
    pairs: document.getElementById("pairs"),
    timefill: document.getElementById("timefill"),
    modal: document.getElementById("modal"),
    modalKicker: document.getElementById("modal-kicker"),
    modalTitle: document.getElementById("modal-title"),
    modalText: document.getElementById("modal-text"),
    modalRestart: document.getElementById("modal-restart")
  };

  // Sonidos (rutas relativas al HTML)
  var sounds = {
    click: new Audio("./sounds/click.wav"),
    right: new Audio("./sounds/right.wav"),
    wrong: new Audio("./sounds/wrong.wav"),
    win: new Audio("./sounds/win.wav"),
    lose: new Audio("./sounds/lose.wav")
  };
  sounds.win.volume = 0.7;
  sounds.lose.volume = 0.7;

  function play(name) {
    var s = sounds[name];
    if (!s) return;
    try { s.currentTime = 0; s.play(); } catch (e) { /* autoplay bloqueado */ }
  }

  var deck = [];
  var first = null;
  var lock = false;
  var moves = 0;
  var matched = 0;
  var timeLeft = TOTAL_TIME;
  var timerId = null;
  var started = false;

  function shuffle(arr) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }

  function buildDeck() {
    deck = [];
    for (var n = 1; n <= PAIRS; n++) { deck.push(n); deck.push(n); }
    shuffle(deck);
  }

  function renderBoard() {
    els.board.innerHTML = "";
    for (var i = 0; i < deck.length; i++) {
      var card = document.createElement("button");
      card.type = "button";
      card.className = "mm-card";
      card.setAttribute("data-index", String(i));
      card.setAttribute("aria-label", "Carta oculta");
      card.innerHTML =
        '<span class="mm-card__inner">' +
          '<span class="mm-card__face mm-card__face--back">?</span>' +
          '<span class="mm-card__face mm-card__face--front">' +
            '<img src="./images/' + deck[i] + '.png" alt="">' +
          "</span>" +
        "</span>";
      card.addEventListener("click", onCardClick);
      els.board.appendChild(card);
    }
  }

  function updateHud() {
    els.moves.textContent = String(moves);
    els.pairs.textContent = matched + " / " + PAIRS;
    els.timer.textContent = timeLeft + "s";
    var pct = Math.max(0, (timeLeft / TOTAL_TIME) * 100);
    els.timefill.style.width = pct + "%";
    var low = timeLeft <= 5;
    els.timer.classList.toggle("is-low", low);
    els.timefill.classList.toggle("is-low", low);
  }

  function startTimer() {
    if (started) return;
    started = true;
    timerId = setInterval(function () {
      timeLeft -= 1;
      updateHud();
      if (timeLeft <= 0) {
        clearInterval(timerId);
        timerId = null;
        onLose();
      }
    }, 1000);
  }

  function onCardClick(e) {
    var card = e.currentTarget;
    if (lock) return;
    if (card.classList.contains("is-flipped") || card.classList.contains("is-matched")) return;
    startTimer();

    card.classList.add("is-flipped");
    play("click");

    if (!first) { first = card; return; }

    lock = true;
    moves++;
    updateHud();

    var i1 = Number(first.getAttribute("data-index"));
    var i2 = Number(card.getAttribute("data-index"));

    if (deck[i1] === deck[i2]) {
      first.classList.add("is-matched");
      card.classList.add("is-matched");
      matched++;
      updateHud();
      play("right");
      first = null;
      lock = false;
      if (matched === PAIRS) onWin();
    } else {
      first.classList.add("is-wrong");
      card.classList.add("is-wrong");
      play("wrong");
      var a = first, b = card;
      first = null;
      setTimeout(function () {
        a.classList.remove("is-flipped", "is-wrong");
        b.classList.remove("is-flipped", "is-wrong");
        lock = false;
      }, 800);
    }
  }

  function revealAll() {
    var cards = els.board.querySelectorAll(".mm-card");
    for (var i = 0; i < cards.length; i++) cards[i].classList.add("is-flipped");
  }

  function showModal(kicker, title, text) {
    els.modalKicker.textContent = kicker;
    els.modalTitle.textContent = title;
    els.modalText.textContent = text;
    els.modal.classList.remove("mm-modal--hidden");
  }

  function onWin() {
    if (timerId) { clearInterval(timerId); timerId = null; }
    updateHud();
    play("win");
    setTimeout(function () {
      showModal("¡Completado!", "¡Ganaste!",
        "Encontraste los 8 pares en " + moves + " movimientos y te sobraron " + timeLeft + " segundos.");
    }, 500);
  }

  function onLose() {
    lock = true;
    revealAll();
    play("lose");
    showModal("Sin tiempo", "¡Se acabó el tiempo!",
      "Encontraste " + matched + " de " + PAIRS + " pares en " + moves + " movimientos.");
  }

  function reset() {
    if (timerId) { clearInterval(timerId); timerId = null; }
    first = null; lock = false; moves = 0; matched = 0; timeLeft = TOTAL_TIME; started = false;
    els.modal.classList.add("mm-modal--hidden");
    buildDeck();
    renderBoard();
    updateHud();
  }

  els.modalRestart.addEventListener("click", reset);

  reset();
})();
