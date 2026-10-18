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
  var best = A.storage ? A.storage.getNum("blackjack_best", 0) : 0;
  var bet = 0;
  var deck = [];
  var player = [];
  var dealer = [];
  var roundOver = true;
  var dealerHoleHidden = true;
  var resultDelay = null;

  function cardText(card) {
    return card.r.r + card.s.sym;
  }

  function cache() {
    els.hudChips = document.getElementById("hud-chips");
    els.hudBet = document.getElementById("hud-bet");
    els.hudBest = document.getElementById("hud-best");
    els.hudDiff = document.getElementById("hud-diff");
    els.btnMute = document.getElementById("btn-mute");
    els.btnReset = document.getElementById("btn-reset");
    els.dealerCards = document.getElementById("dealer-cards");
    els.playerCards = document.getElementById("player-cards");
    els.dealerSum = document.getElementById("dealer-sum");
    els.playerSum = document.getElementById("player-sum");
    els.actionsBet = document.getElementById("actions-bet");
    els.actionsPlay = document.getElementById("actions-play");
    els.btnDeal = document.getElementById("btn-deal");
    els.btnHit = document.getElementById("btn-hit");
    els.btnStand = document.getElementById("btn-stand");
    els.btnDouble = document.getElementById("btn-double");
    els.status = document.getElementById("status");
    els.overlayStart = document.getElementById("overlay-start");
    els.overlayOver = document.getElementById("overlay-over");
    els.btnStart = document.getElementById("btn-start");
    els.btnNext = document.getElementById("btn-next");
    els.btnView = document.getElementById("btn-view");
    els.btnResult = document.getElementById("btn-result");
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

  function syncHud() {
    els.hudChips.textContent = chips;
    els.hudBet.textContent = bet;
    els.hudBest.textContent = best;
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
    els.playerCards.innerHTML = "";
    for (var j = 0; j < player.length; j++) els.playerCards.appendChild(cardEl(player[j]));
    els.dealerSum.textContent = dealerHoleHidden ? (dealer.length ? "? + " + handSum(dealer.slice(1)) : "0") : handSum(dealer);
    els.playerSum.textContent = handSum(player);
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

  function updateDouble() {
    els.btnDouble.disabled = !(chips >= bet && player.length === 2 && !roundOver);
  }

  function deal() {
    if (bet <= 0) { els.status.textContent = "Elegí una apuesta para repartir."; return; }
    if (bet > chips) bet = chips;
    startRound();
  }

  function hit() {
    if (roundOver) return;
    var c = draw(); player.push(c);
    renderHands();
    sfx("blip");
    els.status.textContent = "Recibiste " + cardText(c) + " · Suma: " + handSum(player);
    if (handSum(player) > 21) endRound("bust");
    updateDouble();
  }

  function stand() {
    if (roundOver) return;
    var cards = player.map(cardText).join(", ");
    els.status.textContent = "Te plantaste con " + cards + " · Suma: " + handSum(player);
    endRound("stand");
  }

  function dbl() {
    if (roundOver || player.length !== 2 || chips < bet) return;
    chips -= bet;
    bet = bet * 2;
    syncHud();
    var c = draw(); player.push(c);
    renderHands();
    sfx("coin");
    els.status.textContent = "Doblaste y recibiste " + cardText(c) + " · Suma: " + handSum(player);
    endRound("stand");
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
    if (result === "win") { if (chips > best) { best = chips; if (A.storage) A.storage.set("blackjack_best", best); } sfx("win"); vibrate(40); }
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

  function init() {
    cache();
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
      els.actionsBet.classList.remove("bj-actions--hidden");
      bet = 0; syncHud(); renderHands();
    });
    els.btnNext.addEventListener("click", function () {
      els.overlayOver.classList.add("bj-overlay--hidden");
      els.btnResult.classList.add("bj-result--hidden");
      els.actionsBet.classList.remove("bj-actions--hidden");
      bet = 0; syncHud(); updateDouble();
      dealer = []; player = []; dealerHoleHidden = true; renderHands(); els.status.textContent = "Apostá y repartí para empezar.";
    });

    els.btnReset.addEventListener("click", function () {
      chips = 100; best = Math.max(best, 0); if (A.storage) { A.storage.set("blackjack_chips", 100); A.storage.set("blackjack_best", best); } syncHud();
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
