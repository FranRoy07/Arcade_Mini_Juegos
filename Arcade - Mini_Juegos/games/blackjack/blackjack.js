/* Blackjack / 21 */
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

  var DIFFS = {
    easy:   { name: "Fácil",   dealerHitsSoft17: false },
    normal: { name: "Normal",  dealerHitsSoft17: true  },
    hard:   { name: "Difícil", dealerHitsSoft17: true  }
  };

  var SUITS = [
    { sym: "♦", color: "red" },
    { sym: "♥", color: "red" },
    { sym: "♠", color: "black" },
    { sym: "♣", color: "black" }
  ];
  var RANKS = [
    { r: "A", v: [1, 11] },
    { r: "2", v: [2] },
    { r: "3", v: [3] },
    { r: "4", v: [4] },
    { r: "5", v: [5] },
    { r: "6", v: [6] },
    { r: "7", v: [7] },
    { r: "8", v: [8] },
    { r: "9", v: [9] },
    { r: "10", v: [10] },
    { r: "J", v: [10] },
    { r: "Q", v: [10] },
    { r: "K", v: [10] }
  ];

  var els = {};
  var diff = "easy";
  var chips = A.storage ? A.storage.getNum("blackjack_chips", 100) : 100;
  function bestKey() { return "blackjack_best_" + diff; }
  var oldBest = A.storage ? A.storage.getNum("blackjack_best", 0) : 0;
  var best = A.storage ? A.storage.getNum(bestKey(), oldBest) : 0;
  if (oldBest && !A.storage.getNum(bestKey(), 0)) A.storage.set(bestKey(), oldBest);
  var bet = 0;
  var deck = [];
  var player = [];
  var dealer = [];
  var roundOver = true;
  var dealerHoleHidden = true;
  var resultDelay = null;
  var paused = false;

  var mode = "solo";
  var P2_TARGET = 5;
  var p2 = { hands: [[], []], wins: [0, 0], turn: 0, handNo: 0, phase: "idle", busted: [false, false], matchOver: false };

  function cardText(card) {
    return card.r.r + card.s.sym;
  }

  function cache() {
    els.hudChips = document.getElementById("hud-chips");
    els.hudBet = document.getElementById("hud-bet");
    els.hudBest = document.getElementById("hud-best");
    els.hudDiff = document.getElementById("hud-diff");
    els.stat1Label = document.getElementById("stat1-label");
    els.stat2Label = document.getElementById("stat2-label");
    els.stat3Label = document.getElementById("stat3-label");
    els.bar = document.getElementById("bj-bar");
    els.betChips = document.getElementById("bet-chips");
    els.diffsStart = document.getElementById("diffs-start");
    els.diffsOver = document.getElementById("diffs-over");
    els.helpSolo = document.getElementById("help-solo");
    els.helpP2 = document.getElementById("help-p2");
    els.handDealer = document.getElementById("hand-dealer");
    els.handP1  = document.getElementById("hand-p1");
    els.handP2  = document.getElementById("hand-p2");
    els.p1Name  = document.getElementById("p1-name");
    els.p1Cards = document.getElementById("p1-cards");
    els.p2Cards = document.getElementById("p2-cards");
    els.p1Sum   = document.getElementById("p1-sum");
    els.p2Sum   = document.getElementById("p2-sum");
    els.btnMute = document.getElementById("btn-mute");
    els.btnReset = document.getElementById("btn-reset");
    els.btnPause = document.getElementById("btn-pause");
    els.dealerCards = document.getElementById("dealer-cards");
    els.dealerSum = document.getElementById("dealer-sum");
    els.actionsBet = document.getElementById("actions-bet");
    els.actionsPlay = document.getElementById("actions-play");
    els.btnDeal = document.getElementById("btn-deal");
    els.btnHit = document.getElementById("btn-hit");
    els.btnStand = document.getElementById("btn-stand");
    els.btnDouble = document.getElementById("btn-double");
    els.status = document.getElementById("status");
    els.overlayStart = document.getElementById("overlay-start");
    els.overlayOver = document.getElementById("overlay-over");
    els.overlayPause = document.getElementById("overlay-pause");
    els.btnStart = document.getElementById("btn-start");
    els.btnNext = document.getElementById("btn-next");
    els.btnView = document.getElementById("btn-view");
    els.btnResult = document.getElementById("btn-result");
    els.btnResume = document.getElementById("btn-resume");
    els.btnPauseNew = document.getElementById("btn-pause-new");
    els.overKicker = document.getElementById("over-kicker");
    els.overTitle = document.getElementById("over-title");
    els.overText = document.getElementById("over-text");
    els.overBest = document.getElementById("over-best");
  }

  function syncDiffBtns() {
    var btns = document.querySelectorAll(".bj-diff__btn");
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.toggle("is-active", btns[i].getAttribute("data-diff") === diff);
    }
    els.hudDiff.textContent = "Dificultad: " + DIFFS[diff].name;
  }

  function syncModeBtns() {
    var btns = document.querySelectorAll(".bj-mode__btn");
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.toggle("is-active", btns[i].getAttribute("data-mode") === mode);
    }
  }

  function setMode(m) {
    mode = m;
    var solo = m !== "p2";
    els.betChips.classList.toggle("bj-hidden", !solo);
    els.diffsStart.classList.toggle("bj-hidden", !solo);
    els.diffsOver.classList.toggle("bj-hidden", !solo);
    els.bar.classList.toggle("bj-hidden", !solo);
    els.helpSolo.classList.toggle("bj-hidden", !solo);
    els.helpP2.classList.toggle("bj-hidden", solo);
    els.btnDouble.classList.toggle("bj-hidden", !solo);
    if (solo) {
      els.stat1Label.textContent = "Fichas";
      els.stat2Label.textContent = "Apuesta";
      els.stat3Label.textContent = "Mejor ganancia";
      if (els.p1Name) els.p1Name.textContent = "Tu mano";
      els.handP1.classList.remove("bj-hidden");
      els.handP2.classList.add("bj-hidden");
      els.btnNext.textContent = "Siguiente ronda";
      els.handDealer.classList.remove("is-active");
      els.handP1.classList.remove("is-active");
    } else {
      els.stat1Label.textContent = "Jugador 1";
      els.stat2Label.textContent = "Jugador 2";
      els.stat3Label.textContent = "Mano";
      if (els.p1Name) els.p1Name.textContent = "Jugador 1";
      els.handP1.classList.remove("bj-hidden");
      els.handP2.classList.remove("bj-hidden");
      els.btnNext.textContent = "Siguiente mano";
    }
    syncModeBtns(); syncHud();
  }

  function syncHud() {
    if (mode === "p2") {
      els.hudChips.textContent = p2.wins[0];
      els.hudBet.textContent = p2.wins[1];
      els.hudBest.textContent = p2.handNo;
    } else {
      els.hudChips.textContent = chips;
      els.hudBet.textContent = bet;
      els.hudBest.textContent = best;
    }
  }

  function newDeck() {
    deck = [];
    for (var s = 0; s < SUITS.length; s++) {
      for (var r = 0; r < RANKS.length; r++) {
        deck.push({ s: SUITS[s], r: RANKS[r], hidden: false });
      }
    }
    for (var i = deck.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = deck[i]; deck[i] = deck[j]; deck[j] = tmp;
    }
  }

  function draw() {
    if (deck.length === 0) newDeck();
    return deck.pop();
  }

  function cardEl(card) {
    var div = document.createElement("div");
    div.className = "bj-card " + (card.s.color === "red" ? "is-red" : "is-black");
    if (card.hidden) div.classList.add("is-hidden");
    div.innerHTML = '<span class="bj-card__top">' + card.r.r + '</span><span class="bj-card__suit">' + card.s.sym + '</span><span class="bj-card__bottom">' + card.r.r + '</span>';
    return div;
  }

  function handSum(hand) {
    var total = 0;
    var aces = 0;
    for (var i = 0; i < hand.length; i++) {
      var v = hand[i].r.v;
      if (v.length === 2) { total += 11; aces++; } else total += v[0];
    }
    while (total > 21 && aces > 0) { total -= 10; aces--; }
    return total;
  }

  function isBlackjack(hand) { return hand.length === 2 && handSum(hand) === 21; }

  function isSoft17(hand) {
    var total = 0;
    var aces = 0;
    for (var i = 0; i < hand.length; i++) {
      var v = hand[i].r.v;
      if (v.length === 2) { total += 11; aces++; } else total += v[0];
    }
    var soft = aces > 0 && total <= 21;
    if (!soft) return false;
    while (total > 21 && aces > 0) { total -= 10; aces--; }
    return total === 17 && aces > 0;
  }

  function renderHands() {
    els.dealerCards.innerHTML = "";
    for (var i = 0; i < dealer.length; i++) els.dealerCards.appendChild(cardEl(dealer[i]));
    els.p1Cards.innerHTML = "";
    for (var j = 0; j < player.length; j++) els.p1Cards.appendChild(cardEl(player[j]));
    els.dealerSum.textContent = dealerHoleHidden ? (dealer.length ? "? + " + handSum(dealer.slice(1)) : "0") : handSum(dealer);
    els.p1Sum.textContent = handSum(player);
  }

  function startRound() {
    roundOver = false;
    if (resultDelay) { clearTimeout(resultDelay); resultDelay = null; }
    els.overlayOver.classList.add("bj-overlay--hidden");
    dealerHoleHidden = true;
    player = []; dealer = [];
    if (deck.length < 15) newDeck();
    player.push(draw()); dealer.push(draw()); player.push(draw()); dealer.push(draw());
    dealer[1].hidden = true;
    renderHands();
    els.actionsBet.classList.add("bj-actions--hidden");
    els.actionsPlay.classList.remove("bj-actions--hidden");
    els.status.textContent = "Tu turno. Pedí, plantate o doblá.";
    sfx("blip");
    updateDouble();
  }

  // ---------------------------- Pause ----------------------------
  function pause() {
    if (paused) return;
    if (mode === "p2") {
      if (p2.phase !== "play" || p2.matchOver) return;
    } else if (roundOver) {
      return;
    }
    paused = true;
    var pauseText = els.overlayPause.querySelector(".bj-overlay__text");
    if (pauseText) {
      pauseText.textContent = mode === "p2"
        ? "Mano " + p2.handNo + " · Jugador 1: " + p2.wins[0] + " · Jugador 2: " + p2.wins[1]
        : "Fichas: " + chips + " · Apuesta: " + bet + " · Dificultad: " + DIFFS[diff].name;
    }
    els.btnPause.textContent = "▶ Seguir";
    els.overlayPause.classList.remove("bj-overlay--hidden");
    if (resultDelay) { clearTimeout(resultDelay); resultDelay = null; }
  }

  function resume() {
    if (!paused) return;
    paused = false;
    els.btnPause.textContent = "⏸ Pausa";
    els.overlayPause.classList.add("bj-overlay--hidden");
  }

  function updateDouble() {
    els.btnDouble.disabled = !(chips >= bet && player.length === 2 && !roundOver);
  }

  function deal() {
    if (paused) return;
    if (mode === "p2") { p2StartMatch(); return; }
    if (!roundOver) return;
    if (bet <= 0) { els.status.textContent = "Elegí una apuesta para repartir."; return; }
    if (bet > chips) bet = chips;
    startRound();
  }

  function hit() {
    if (mode === "p2") { p2Hit(); return; }
    if (roundOver || paused) return;
    var c = draw(); player.push(c);
    renderHands();
    sfx("blip");
    els.status.textContent = "Recibiste " + cardText(c) + " · Suma: " + handSum(player);
    if (handSum(player) > 21) endRound("bust");
    updateDouble();
  }

  function stand() {
    if (mode === "p2") { p2Stand(); return; }
    if (roundOver || paused) return;
    var cards = player.map(cardText).join(", ");
    els.status.textContent = "Te plantaste con " + cards + " · Suma: " + handSum(player);
    endRound("stand");
  }

  function dbl() {
    if (roundOver || paused || player.length !== 2 || chips < bet) return;
    chips -= bet;
    bet = bet * 2;
    syncHud();
    var c = draw(); player.push(c);
    renderHands();
    sfx("coin");
    els.status.textContent = "Doblaste y recibiste " + cardText(c) + " · Suma: " + handSum(player);
    endRound("stand");
  }

  function p2StartMatch() {
    p2.wins = [0, 0];
    p2.handNo = 0;
    p2.matchOver = false;
    p2Deal();
  }

  function p2Deal() {
    if (deck.length < 15) newDeck();
    p2.handNo++;
    p2.hands = [[], []];
    dealer = [];
    p2.busted = [false, false];
    p2.turn = 0;
    p2.phase = "play";
    dealer.push(draw()); dealer.push(draw());
    dealer[1].hidden = true;
    p2.hands[0].push(draw()); p2.hands[1].push(draw());
    p2.hands[0].push(draw()); p2.hands[1].push(draw());
    dealerHoleHidden = true;
    if (resultDelay) { clearTimeout(resultDelay); resultDelay = null; }
    els.overlayOver.classList.add("bj-overlay--hidden");
    els.btnResult.classList.add("bj-result--hidden");
    els.actionsBet.classList.add("bj-actions--hidden");
    els.actionsPlay.classList.remove("bj-actions--hidden");
    els.status.textContent = "Mano " + p2.handNo + " · Turno de Jugador 1. Pedí o plantate.";
    sfx("blip");
    renderP2(); syncHud();
  }

  function renderP2() {
    els.dealerCards.innerHTML = "";
    for (var i = 0; i < dealer.length; i++) els.dealerCards.appendChild(cardEl(dealer[i]));
    els.dealerSum.textContent = dealerHoleHidden ? (dealer.length ? "? + " + handSum(dealer.slice(1)) : "0") : handSum(dealer);
    els.p1Cards.innerHTML = "";
    for (var j = 0; j < p2.hands[0].length; j++) els.p1Cards.appendChild(cardEl(p2.hands[0][j]));
    els.p1Sum.textContent = handSum(p2.hands[0]);
    els.p2Cards.innerHTML = "";
    for (var k = 0; k < p2.hands[1].length; k++) els.p2Cards.appendChild(cardEl(p2.hands[1][k]));
    els.p2Sum.textContent = handSum(p2.hands[1]);
    var active = p2.phase === "play" ? p2.turn : -1;
    els.handP1.classList.toggle("is-active", active === 0);
    els.handP2.classList.toggle("is-active", active === 1);
    els.handDealer.classList.remove("is-active");
  }

  function p2Hit() {
    if (paused || p2.phase !== "play") return;
    var h = p2.hands[p2.turn];
    var c = draw(); h.push(c);
    renderP2(); sfx("blip");
    var s = handSum(h);
    var who = p2.turn === 0 ? "Jugador 1" : "Jugador 2";
    if (s > 21) {
      p2.busted[p2.turn] = true;
      els.status.textContent = who + " se pasó (" + s + ").";
      p2Advance();
    } else {
      els.status.textContent = who + " recibió " + cardText(c) + " · Suma: " + s;
    }
  }

  function p2Stand() {
    if (paused || p2.phase !== "play") return;
    var who = p2.turn === 0 ? "Jugador 1" : "Jugador 2";
    els.status.textContent = who + " se plantó con " + handSum(p2.hands[p2.turn]) + ".";
    p2Advance();
  }

  function p2Advance() {
    if (p2.turn === 0) {
      p2.turn = 1;
      renderP2();
      els.status.textContent = "Turno de Jugador 2. Pedí o plantate.";
      if (typeof A.toast === "function") { try { A.toast("Turno de Jugador 2"); } catch (e) {} }
    } else {
      p2Resolve();
    }
  }

  function p2Resolve() {
    p2.phase = "done";
    els.actionsPlay.classList.add("bj-actions--hidden");
    dealer[1].hidden = false; dealerHoleHidden = false;
    while (handSum(dealer) < 17 || (DIFFS[diff].dealerHitsSoft17 && isSoft17(dealer) && handSum(dealer) === 17)) {
      dealer.push(draw());
    }
    var s1 = handSum(p2.hands[0]), s2 = handSum(p2.hands[1]), ds = handSum(dealer);
    function res(p) {
      if (p > 21) return "lose";
      if (ds > 21) return "win";
      if (p === ds) return "push";
      return p > ds ? "win" : "lose";
    }
    function resLabel(r) { return r === "win" ? "gana" : r === "lose" ? "pierde" : "empate"; }
    var r1 = res(s1), r2 = res(s2);
    if (r1 === "win") p2.wins[0]++;
    if (r2 === "win") p2.wins[1]++;
    if (p2.wins[0] >= P2_TARGET || p2.wins[1] >= P2_TARGET) p2.matchOver = true;

    var detail = "J1: " + s1 + " (" + resLabel(r1) + ") · J2: " + s2 + " (" + resLabel(r2) + ") · Crupier: " + ds;
    els.overKicker.textContent = p2.matchOver
      ? (p2.wins[0] > p2.wins[1] ? "¡Jugador 1 gana la partida!" : "¡Jugador 2 gana la partida!")
      : "Mano " + p2.handNo;
    els.overKicker.classList.toggle("is-win", p2.matchOver && p2.wins[0] > p2.wins[1]);
    els.overKicker.classList.toggle("is-lose", p2.matchOver && p2.wins[1] > p2.wins[0]);
    els.overKicker.classList.toggle("is-push", !p2.matchOver);
    els.overTitle.textContent = p2.matchOver ? "Fin de partida" : "Resultado de la mano";
    els.overText.textContent = detail;
    els.overBest.textContent = "Marcador: J1 " + p2.wins[0] + " — " + p2.wins[1] + " J2";
    els.btnNext.textContent = p2.matchOver ? "Revancha" : "Siguiente mano";
    renderP2(); syncHud();
    sfx(p2.matchOver ? "win" : "blip");
    els.btnResult.classList.add("bj-result--hidden");
    if (resultDelay) clearTimeout(resultDelay);
    resultDelay = setTimeout(function () {
      els.overlayOver.classList.remove("bj-overlay--hidden");
    }, 1200);
  }

  function endRound(reason) {
    roundOver = true;
    els.actionsPlay.classList.add("bj-actions--hidden");
    els.btnDouble.disabled = true;

    dealer[1].hidden = false;
    dealerHoleHidden = false;
    renderHands();

    var ps = handSum(player);
    if (ps > 21) {
      var text = "Te pasaste (" + ps + "). Perdés. Tus cartas: " + player.map(cardText).join(", ") + " (" + ps + "). Crupier: " + dealer.map(cardText).join(", ") + " (" + handSum(dealer) + ").";
      finish("lose", text); return;
    }

    while (handSum(dealer) < 17 || (DIFFS[diff].dealerHitsSoft17 && isSoft17(dealer) && handSum(dealer) === 17)) {
      dealer.push(draw()); renderHands();
    }

    var ds = handSum(dealer);
    var pbj = isBlackjack(player);
    var dbj = isBlackjack(dealer);

    if (pbj && !dbj) {
      var win = Math.floor(bet * 1.5);
      chips += bet + win;
      var t1 = "Blackjack natural. Ganás. Tus cartas: " + player.map(cardText).join(", ") + " (21). Crupier: " + dealer.map(cardText).join(", ") + " (" + ds + ").";
      finish("win", t1); return;
    }
    if (dbj && !pbj) {
      var t2 = "El crupier tiene Blackjack. Perdés. Tus cartas: " + player.map(cardText).join(", ") + " (" + ps + "). Crupier: " + dealer.map(cardText).join(", ") + " (21).";
      finish("lose", t2); return;
    }
    if (dbj && pbj) {
      chips += bet;
      var t3 = "Ambos Blackjack. Push. Ambas manos 21.";
      finish("push", t3); return;
    }
    if (ds > 21) {
      chips += bet * 2;
      var t4 = "El crupier se pasa (" + ds + "). Ganás. Tus cartas: " + player.map(cardText).join(", ") + " (" + ps + "). Crupier: " + dealer.map(cardText).join(", ") + " (" + ds + ").";
      finish("win", t4); return;
    }
    if (ps > ds) {
      chips += bet * 2;
      var t5 = "Ganás. " + ps + " vs " + ds + ". Tus cartas: " + player.map(cardText).join(", ") + " (" + ps + "). Crupier: " + dealer.map(cardText).join(", ") + " (" + ds + ").";
      finish("win", t5); return;
    }
    if (ps < ds) {
      var t6 = "Perdés. " + ps + " vs " + ds + ". Tus cartas: " + player.map(cardText).join(", ") + " (" + ps + "). Crupier: " + dealer.map(cardText).join(", ") + " (" + ds + ").";
      finish("lose", t6); return;
    }
    chips += bet;
    var t7 = "Empate (push). " + ps + " vs " + ds + ".";
    finish("push", t7);
  }

  function finish(result, text) {
    if (result === "win") { if (chips > best) { best = chips; if (A.storage) A.storage.set(bestKey(), best); } sfx("win"); vibrate(40); }
    if (result === "lose") { sfx("hit"); vibrate([0, 40, 60, 40]); }
    if (result === "push") { sfx("blip"); }
    syncHud();
    if (A.storage) A.storage.set("blackjack_chips", chips);

    els.overKicker.textContent = result === "win" ? "¡Ganaste!" : result === "lose" ? "Perdiste" : "Empate";
    els.overKicker.classList.toggle("is-win", result === "win");
    els.overKicker.classList.toggle("is-lose", result === "lose");
    els.overKicker.classList.toggle("is-push", result === "push");
    els.overTitle.textContent = result === "win" ? "Buena mano" : result === "lose" ? "Mala suerte" : "Push";
    els.overText.textContent = text + " · Fichas: " + chips;
    els.overBest.textContent = "Mejor ganancia: " + best;
    els.actionsPlay.classList.add("bj-actions--hidden");
    els.actionsBet.classList.add("bj-actions--hidden");
    renderHands();
    els.btnResult.classList.add("bj-result--hidden");
    if (resultDelay) clearTimeout(resultDelay);
    resultDelay = setTimeout(function () {
      els.overlayOver.classList.remove("bj-overlay--hidden");
      bet = 0;
      syncHud();
      updateDouble();
    }, 1200);
  }

  function newGame() {
    paused = false;
    roundOver = true;
    bet = 0;
    chips = 100;
    if (resultDelay) { clearTimeout(resultDelay); resultDelay = null; }
    if (A.storage) A.storage.set("blackjack_chips", chips);
    newDeck();
    player = [];
    dealer = [];
    dealerHoleHidden = true;
    if (mode === "p2") {
      p2 = { hands: [[], []], wins: [0, 0], turn: 0, handNo: 0, phase: "idle", busted: [false, false], matchOver: false };
    }
    els.overlayStart.classList.add("bj-overlay--hidden");
    els.overlayPause.classList.add("bj-overlay--hidden");
    els.overlayOver.classList.add("bj-overlay--hidden");
    els.btnResult.classList.add("bj-result--hidden");
    els.actionsPlay.classList.add("bj-actions--hidden");
    els.actionsBet.classList.remove("bj-actions--hidden");
    els.btnPause.textContent = "⏸ Pausa";
    els.status.textContent = mode === "p2"
      ? "Presioná Repartir para empezar la mano."
      : "Apostá y repartí para empezar.";
    renderHands();
    if (mode === "p2") renderP2();
    syncHud();
    updateDouble();
  }

  function init() {
    cache();
    setMode("solo");
    syncDiffBtns();
    syncHud();
    newDeck();

    document.querySelectorAll(".bj-bet .bj-chip-btn").forEach(function (b) {
      b.addEventListener("click", function () {
        var v = b.getAttribute("data-bet");
        if (v === "max") bet = chips; else { var dv = parseInt(v, 10); bet = Math.max(0, bet + dv); }
        if (bet > chips) bet = chips;
        syncHud();
      });
    });

    els.btnDeal.addEventListener("click", deal);
    els.btnHit.addEventListener("click", hit);
    els.btnStand.addEventListener("click", stand);
    els.btnDouble.addEventListener("click", dbl);

    els.btnPause.addEventListener("click", function () { if (paused) resume(); else pause(); });
    els.btnResume.addEventListener("click", resume);
    els.btnPauseNew.addEventListener("click", newGame);

    els.btnView.addEventListener("click", function () {
      els.overlayOver.classList.add("bj-overlay--hidden");
      els.btnResult.classList.remove("bj-result--hidden");
    });
    els.btnResult.addEventListener("click", function () {
      els.overlayOver.classList.remove("bj-overlay--hidden");
      els.btnResult.classList.add("bj-result--hidden");
    });

    els.btnStart.addEventListener("click", function () {
      els.overlayStart.classList.add("bj-overlay--hidden");
      if (mode === "p2") {
        els.actionsBet.classList.remove("bj-actions--hidden");
        els.actionsPlay.classList.add("bj-actions--hidden");
        renderP2(); syncHud();
        els.status.textContent = "Presioná Repartir para empezar la mano.";
        return;
      }
      els.actionsBet.classList.remove("bj-actions--hidden");
      bet = 0; syncHud(); renderHands();
    });
    els.btnNext.addEventListener("click", function () {
      els.overlayOver.classList.add("bj-overlay--hidden");
      els.btnResult.classList.add("bj-result--hidden");
      if (mode === "p2") {
        if (p2.matchOver) p2StartMatch(); else p2Deal();
        return;
      }
      els.actionsBet.classList.remove("bj-actions--hidden");
      bet = 0; syncHud(); updateDouble();
      dealer = []; player = []; dealerHoleHidden = true; renderHands(); els.status.textContent = "Apostá y repartí para empezar.";
    });

    document.querySelectorAll(".bj-mode__btn").forEach(function (b) {
      b.addEventListener("click", function () {
        var m = b.getAttribute("data-mode");
        if (m === mode) return;
        setMode(m);
        sfx("blip");
        if (mode === "solo" && A.storage) {
          best = A.storage.getNum(bestKey(), 0);
          syncHud();
        }
      });
    });

    els.btnReset.addEventListener("click", function () {
      chips = 100; best = Math.max(best, 0); if (A.storage) { A.storage.set("blackjack_chips", 100); A.storage.set(bestKey(), best); } syncHud();
      els.status.textContent = "Fichas reiniciadas.";
    });

    els.btnMute.addEventListener("click", function () {
      if (typeof sound.toggle === "function") sound.toggle();
      var muted = typeof sound.isMuted === "function" ? sound.isMuted() : false;
      els.btnMute.textContent = "Sonido: " + (muted ? "OFF" : "ON");
    });

    document.querySelectorAll(".bj-diff__btn").forEach(function (b) {
      b.addEventListener("click", function () {
        var d = b.getAttribute("data-diff");
        if (d === diff) return;
        diff = d;
        syncDiffBtns();
        sfx("blip");
        if (mode === "solo" && A.storage) {
          best = A.storage.getNum(bestKey(), 0);
          syncHud();
        }
      });
    });

    els.overlayStart.classList.remove("bj-overlay--hidden");
    els.overlayOver.classList.add("bj-overlay--hidden");
    els.actionsPlay.classList.add("bj-actions--hidden");
    els.actionsBet.classList.add("bj-actions--hidden");
    syncHud();
    updateDouble();
    dealer = []; player = []; dealerHoleHidden = true; renderHands();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
