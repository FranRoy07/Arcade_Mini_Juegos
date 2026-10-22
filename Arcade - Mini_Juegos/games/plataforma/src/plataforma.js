/* =====================================================================
   Caza Estrellas — plataformas 2D con Phaser
   Tier 1: 3 vidas, récord persistente, salto variable + coyote, SFX, pausa.
   Tier 2: power-ups (reloj/escudo/imán), estrella dorada, combo xN,
           dificultad progresiva, partículas y screen shake.
   ===================================================================== */
(function () {
  "use strict";

  var A = window.Arcade || {};
  var clamp = A.clamp || function (v, a, b) { return v < a ? a : (v > b ? b : v); };
  var S = A.sound || { ensure: function () {}, unlock: function () {}, jump: function () {}, coin: function () {}, hit: function () {}, power: function () {}, over: function () {}, win: function () {}, pop: function () {}, isMuted: function () { return false; }, toggle: function () { return false; } };
  var vibrate = A.vibrate || function () {};

  var TOTAL_TIME = 30;
  var START_LIVES = 3;
  var MAX_BOMBS = 8;
  var MAX_ACTIVE_BOMBS = 10;

  var els = {
    hud: document.getElementById("hud"),
    score: document.getElementById("hud-score"),
    best: document.getElementById("hud-best"),
    round: document.getElementById("hud-round"),
    mult: document.getElementById("hud-mult"),
    lives: document.getElementById("hud-lives"),
    time: document.getElementById("hud-time"),
    timefill: document.getElementById("hud-timefill"),
    power: document.getElementById("hud-power"),
    pause: document.getElementById("btn-pause"),
    overlayStart: document.getElementById("overlay-start"),
    overlayPause: document.getElementById("overlay-pause"),
    overlayOver: document.getElementById("overlay-over"),
    overKicker: document.getElementById("over-kicker"),
    overTitle: document.getElementById("over-title"),
    overScore: document.getElementById("over-score"),
    overBest: document.getElementById("over-best"),
    btnPlay: document.getElementById("btn-play"),
    btnRetry: document.getElementById("btn-retry"),
    btnResume: document.getElementById("btn-resume"),
    btnPauseNew: document.getElementById("btn-pause-new"),
    mute: document.getElementById("btn-mute")
  };
  var stage = document.querySelector(".pr-stage");
  function setPlaying(on) { if (stage) stage.classList.toggle("is-playing", on); }

  var touch = { left: false, right: false, up: false };

  // Estado del juego
  var game = null;
  var scene = null;
  var paused = false;
  var gameOver = false;
  var score = 0;
  var round = 1;
  var lives = START_LIVES;
  var combo = 0;
  var invuln = 0;
  var shieldT = 0;
  var magnetT = 0;
  var initialTime = TOTAL_TIME;
  var timerEvent = null;
  var jumpConsumed = false;
  var jumpHeld = false;
  var coyote = 0;
  var ON_GROUND_EPS = 0.06;
  var best = A.storage ? A.storage.getNum("plataforma_best", 0) : Number(localStorage.getItem("plataforma_best") || 0);

  // Objetos Phaser
  var player, platforms, stars, bombs, powerups, cursors, wasd, goldenStar = null, magnetGfx = null;

  var config = {
    type: Phaser.AUTO,
    parent: "game-canvas",
    width: 800,
    height: 600,
    backgroundColor: "#0b1024",
    physics: { default: "arcade", arcade: { gravity: { y: 300 }, debug: false } },
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene: { preload: preload, create: create, update: update }
  };

  // ----- HUD -----
  function multiplier() { return clamp(1 + Math.floor(combo / 5), 1, 5); }
  function setScore() { els.score.textContent = String(score); }
  function setBest() { els.best.textContent = String(best); }
  function setRound() { els.round.textContent = String(round); }
  function setMult() { els.mult.textContent = "x" + multiplier(); }
  function setLives() {
    var html = "";
    for (var i = 0; i < START_LIVES; i++) {
      html += '<span class="pr-heart' + (i < lives ? " is-on" : "") + '">&#9829;</span>';
    }
    els.lives.innerHTML = html;
  }
  function setTime() {
    els.time.textContent = String(initialTime);
    var pct = Math.max(0, (initialTime / TOTAL_TIME) * 100);
    els.timefill.style.width = pct + "%";
    els.timefill.classList.toggle("is-low", initialTime <= 5);
  }
  function setPower() {
    var parts = [];
    if (shieldT > 0) parts.push('<span class="pr-chip pr-chip--shield">ESCUDO ' + Math.ceil(shieldT) + 's</span>');
    if (magnetT > 0) parts.push('<span class="pr-chip pr-chip--magnet">IMÁN ' + Math.ceil(magnetT) + 's</span>');
    els.power.innerHTML = parts.join("");
  }
  function showHud(show) { els.hud.style.display = show ? "flex" : "none"; }

  function showGameOver(kicker, title) {
    els.overKicker.textContent = kicker;
    els.overTitle.textContent = title;
    els.overScore.textContent = String(score);
    var isRecord = score > best;
    if (isRecord) { best = score; if (A.storage) A.storage.set("plataforma_best", best); else localStorage.setItem("plataforma_best", String(best)); }
    els.overBest.textContent = isRecord ? "¡Nuevo récord de puntaje!" : "Récord: " + best;
    setBest();
    showHud(false);
    setPlaying(false);
    els.overlayOver.classList.remove("pr-hidden");
  }

  // ----- Ciclo -----
  function startGame() {
    S.ensure(); S.unlock();
    if (game) { game.destroy(true); game = null; }

    score = 0; round = 1; lives = START_LIVES; combo = 0;
    invuln = 0; shieldT = 0; magnetT = 0; paused = false; gameOver = false;
    initialTime = TOTAL_TIME; goldenStar = null;

    setScore(); setBest(); setRound(); setMult(); setLives(); setTime(); setPower();
    showHud(true);
    els.overlayStart.classList.add("pr-hidden");
    els.overlayPause.classList.add("pr-hidden");
    els.overlayOver.classList.add("pr-hidden");

    setPlaying(true);
    game = new Phaser.Game(config);
  }

  // ----- Escena -----
  function preload() {
    this.load.image("sky", "assets/sky.png");
    this.load.image("ground", "assets/platform.png");
    this.load.image("star", "assets/star.png");
    this.load.image("bomb", "assets/bomb.png");
    this.load.spritesheet("dude", "assets/dude.png", { frameWidth: 32, frameHeight: 48 });
  }

  function makePowerTextures(sc) {
    function tex(key, draw) {
      var g = sc.add.graphics();
      draw(g);
      g.generateTexture(key, 36, 36);
      g.destroy();
    }
    tex("pw_clock", function (g) {
      g.fillStyle(0xffd166, 1); g.fillCircle(18, 18, 16);
      g.lineStyle(3, 0x1a1a1a, 1);
      g.beginPath(); g.moveTo(18, 18); g.lineTo(18, 8); g.strokePath();
      g.beginPath(); g.moveTo(18, 18); g.lineTo(26, 18); g.strokePath();
    });
    tex("pw_shield", function (g) {
      g.fillStyle(0x00e5ff, 1); g.fillCircle(18, 18, 16);
      g.fillStyle(0x04202a, 1);
      g.beginPath(); g.moveTo(18, 8); g.lineTo(27, 12); g.lineTo(25, 24);
      g.lineTo(18, 29); g.lineTo(11, 24); g.lineTo(9, 12); g.closePath(); g.fillPath();
    });
    tex("pw_magnet", function (g) {
      g.fillStyle(0xff4d8d, 1); g.fillCircle(18, 18, 16);
      g.lineStyle(5, 0xffffff, 1);
      g.beginPath(); g.arc(18, 20, 8, Math.PI, 0, false); g.strokePath();
      g.beginPath(); g.moveTo(10, 20); g.lineTo(10, 27); g.strokePath();
      g.beginPath(); g.moveTo(26, 20); g.lineTo(26, 27); g.strokePath();
    });
  }

  function create() {
    scene = this;
    makePowerTextures(this);

    this.add.image(400, 300, "sky");

    platforms = this.physics.add.staticGroup();
    platforms.create(400, 568, "ground").setScale(2).refreshBody();
    platforms.create(600, 400, "ground");
    platforms.create(50, 250, "ground");
    platforms.create(750, 220, "ground");

    player = this.physics.add.sprite(100, 450, "dude");
    player.setCollideWorldBounds(true);
    player.setBounce(0.2);

    this.anims.create({ key: "left", frames: this.anims.generateFrameNumbers("dude", { start: 0, end: 3 }), frameRate: 10, repeat: -1 });
    this.anims.create({ key: "turn", frames: [{ key: "dude", frame: 4 }], frameRate: 20 });
    this.anims.create({ key: "right", frames: this.anims.generateFrameNumbers("dude", { start: 5, end: 8 }), frameRate: 10, repeat: -1 });

    this.physics.add.collider(player, platforms);

    cursors = this.input.keyboard.createCursorKeys();
    wasd = this.input.keyboard.addKeys({
      up: Phaser.Input.Keyboard.KeyCodes.W,
      left: Phaser.Input.Keyboard.KeyCodes.A,
      down: Phaser.Input.Keyboard.KeyCodes.S,
      right: Phaser.Input.Keyboard.KeyCodes.D,
      space: Phaser.Input.Keyboard.KeyCodes.SPACE
    });

    createStars(this);

    timerEvent = this.time.addEvent({ delay: 1000, callback: onEvent, callbackScope: this, loop: true });

    bombs = this.physics.add.group();
    this.physics.add.collider(bombs, platforms);
    this.physics.add.collider(player, bombs, hitBomb, null, this);

    powerups = this.physics.add.group();
    this.physics.add.collider(powerups, platforms);
    this.physics.add.overlap(player, powerups, collectPower, null, this);

    // capa para el efecto visual del imán
    magnetGfx = this.add.graphics();
    magnetGfx.setDepth(2);
  }

  function createStars(sc) {
    stars = sc.physics.add.group({ key: "star", repeat: 11, setXY: { x: 12, y: 0, stepX: 70 } });
    stars.children.iterate(function (child) {
      child.setBounceY(Phaser.Math.FloatBetween(0.4, 0.8));
    });
    sc.physics.add.collider(stars, platforms);
    sc.physics.add.overlap(player, stars, collectStar, null, sc);
    markGolden();
  }

  function resetStars() {
    goldenStar = null;
    stars.children.iterate(function (child) {
      child.enableBody(true, child.x, 0, true, true);
      child.clearTint();
      child.setData("golden", false);
    });
    markGolden();
  }

  function markGolden() {
    var kids = stars.getChildren();
    if (!kids.length) return;
    goldenStar = kids[Phaser.Math.Between(0, kids.length - 1)];
    goldenStar.setTint(0xffd166);
    goldenStar.setData("golden", true);
  }

  function update() {
    if (gameOver || !player || !player.body || paused) return;

    // timers de power-ups
    if (invuln > 0) { invuln -= this.game.loop.delta / 1000; player.setAlpha(invuln > 0 && Math.floor(invuln * 12) % 2 === 0 ? 0.4 : 1); }
    else player.setAlpha(1);
    var dt = this.game.loop.delta / 1000;
    if (shieldT > 0) shieldT -= dt;
    if (magnetT > 0) magnetT -= dt;
    setPower();

    var left = cursors.left.isDown || wasd.left.isDown || touch.left;
    var right = cursors.right.isDown || wasd.right.isDown || touch.right;
    var jumpDown = cursors.up.isDown || wasd.up.isDown || wasd.space.isDown || touch.up;
    var jumpJust = Phaser.Input.Keyboard.JustDown(cursors.up) || Phaser.Input.Keyboard.JustDown(wasd.up) || Phaser.Input.Keyboard.JustDown(wasd.space);

    if (left) { player.setVelocityX(-170); player.anims.play("left", true); }
    else if (right) { player.setVelocityX(170); player.anims.play("right", true); }
    else { player.setVelocityX(0); player.anims.play("turn"); }

    var onGround = player.body.touching.down || player.body.blocked.down;
    if (onGround) { coyote = 0.1; jumpConsumed = false; } else { coyote = Math.max(0, coyote - dt); }

    // salto con coyote + variable
    if ((jumpJust || (touch.up && !jumpHeld)) && coyote > 0 && !jumpConsumed) {
      player.setVelocityY(-360);
      jumpConsumed = true;
      coyote = 0;
      S.jump();
      puff(this, player.x, player.y + 24, 0xffffff);
    }
    jumpHeld = jumpDown;
    if (!jumpDown && player.body.velocity.y < -120) player.setVelocityY(-120);

    // imán de estrellas (+ efecto visual)
    if (magnetGfx) {
      magnetGfx.clear();
      if (magnetT > 0 && stars) {
        magnetGfx.lineStyle(2, 0xff4d8d, 0.45);
        magnetGfx.strokeCircle(player.x, player.y, 34 + Math.sin(this.time.now / 130) * 4);
        stars.children.iterate(function (child) {
          if (!child.active) return;
          var mdx = player.x - child.x, mdy = player.y - child.y;
          var mdist = Math.sqrt(mdx * mdx + mdy * mdy);
          if (mdist < 320 && mdist > 1) {
            child.x += (mdx / mdist) * 4.2;
            child.y += (mdy / mdist) * 4.2;
            magnetGfx.lineStyle(1, 0xff4d8d, 0.35);
            magnetGfx.lineBetween(child.x, child.y, player.x, player.y);
          }
        });
      }
    }
  }

  function collectStar(playerObj, star) {
    star.disableBody(true, true);
    var mult = multiplier();
    var val = star.getData("golden") ? 50 * mult : 10 * mult;
    score += val;
    combo += 1;
    setScore(); setMult();

    star.getData("golden") ? S.power() : S.coin();
    puff(scene, star.x, star.y, star.getData("golden") ? 0xffd166 : 0xffffff);

    if (stars.countActive(true) === 0) {
      initialTime = TOTAL_TIME;
      setTime();
      round += 1;
      combo = 0;
      setRound(); setMult();

      resetStars();

      // más bombas por ronda (difícil progresivo)
      var bombCount = Math.min(MAX_BOMBS, round - 1);
      for (var i = 0; i < bombCount; i++) spawnBomb(scene);

      maybeSpawnPower(scene);
    }
  }

  function spawnBomb(sc) {
    if (bombs.countActive(true) >= MAX_ACTIVE_BOMBS) return;
    var x = (player.x < 400) ? Phaser.Math.Between(400, 800) : Phaser.Math.Between(0, 400);
    var bomb = bombs.create(x, 16, "bomb");
    bomb.setBounce(1);
    bomb.setCollideWorldBounds(true);
    bomb.setVelocity(Phaser.Math.Between(-200, 200), 20);
  }

  function maybeSpawnPower(sc) {
    if (Math.random() < 0.55) return;
    var kinds = ["pw_clock", "pw_shield", "pw_magnet"];
    var kind = Phaser.Utils.Array.GetRandom(kinds);
    var x = Phaser.Math.Between(80, 720);
    var pw = powerups.create(x, 16, kind);
    pw.setBounce(0.9);
    pw.setCollideWorldBounds(true);
    pw.setVelocity(Phaser.Math.Between(-120, 120), 20);
    pw.setData("kind", kind);
  }

  function collectPower(playerObj, pw) {
    var kind = pw.getData("kind");
    pw.disableBody(true, true);
    S.power();
    puff(scene, pw.x, pw.y, 0x00e5ff);
    if (kind === "pw_clock") { initialTime = Math.min(TOTAL_TIME, initialTime + 5); setTime(); }
    else if (kind === "pw_shield") { shieldT = 5; }
    else if (kind === "pw_magnet") { magnetT = 6; }
    setPower();
  }

  function hitBomb(playerObj, bomb) {
    if (gameOver || invuln > 0) return;

    if (shieldT > 0) {
      shieldT = 0; setPower();
      // El escudo absorbe el golpe pero la bomba sigue activa (con retroceso).
      var kdir = bomb.x >= player.x ? 1 : -1;
      bomb.setVelocity(kdir * 240 + Phaser.Math.Between(-40, 40), -160);
      S.pop();
      puff(scene, bomb.x, bomb.y, 0x00e5ff);
      vibrate(30);
      return;
    }

    // La bomba NO desaparece: sigue rebotando como peligro activo.
    var dir = bomb.x >= player.x ? 1 : -1;
    bomb.setVelocity(dir * 260 + Phaser.Math.Between(-40, 40), -180);
    lives -= 1;
    combo = 0;
    setLives(); setMult();
    S.hit();
    vibrate(60);
    scene.cameras.main.shake(220, 0.012);
    player.setTint(0xff0000);
    player.setVelocityY(-220);
    invuln = 1.4;
    scene.time.delayedCall(300, function () { if (player && player.active) player.clearTint(); });

    if (lives <= 0) {
      gameOver = true;
      if (timerEvent) timerEvent.remove();
      scene.physics.pause();
      player.anims.play("turn");
      S.over();
      showGameOver("Game Over", "Te quedaste sin vidas");
    }
  }

  function onEvent() {
    if (gameOver || paused) return;
    initialTime -= 1;
    setTime();
    if (initialTime <= 0) {
      // perder una vida y reiniciar el tiempo
      lives -= 1;
      combo = 0;
      setLives(); setMult();
      S.hit();
      if (lives <= 0) {
        gameOver = true;
        scene.physics.pause();
        if (player) { player.setTint(0xff0000); player.anims.play("turn"); }
        timerEvent.remove();
        S.over();
        showGameOver("Sin tiempo", "¡Se acabó el tiempo!");
      } else {
        initialTime = TOTAL_TIME;
        setTime();
      }
    }
  }

  // partícula simple sin sistema de partículas
  function puff(sc, x, y, color) {
    for (var i = 0; i < 6; i++) {
      var c = sc.add.circle(x, y, Phaser.Math.Between(2, 4), color, 0.9);
      sc.tweens.add({
        targets: c,
        x: x + Phaser.Math.Between(-26, 26),
        y: y + Phaser.Math.Between(-30, 10),
        alpha: 0,
        scale: 0.2,
        duration: Phaser.Math.Between(280, 520),
        onComplete: function () { this.targets[0].destroy(); }
      });
    }
  }

  // ----- Pausa -----
  function togglePause() {
    if (!scene || gameOver) return;
    if (!paused) {
      paused = true;
      setPlaying(false);
      scene.physics.world.pause();
      if (scene.time) scene.time.paused = true;
      els.overlayPause.classList.remove("pr-hidden");
    } else {
      paused = false;
      setPlaying(true);
      scene.physics.world.resume();
      if (scene.time) scene.time.paused = false;
      els.overlayPause.classList.add("pr-hidden");
    }
  }

  document.addEventListener("keydown", function (e) {
    if (e.code === "KeyP" || e.code === "Escape") { e.preventDefault(); togglePause(); }
  });

  // ----- Entrada táctil -----
  var touchButtons = document.querySelectorAll(".pr-touch__btn[data-dir]");
  Array.prototype.forEach.call(touchButtons, function (btn) {
    var dir = btn.getAttribute("data-dir");
    btn.addEventListener("pointerdown", function (e) { e.preventDefault(); touch[dir] = true; });
    btn.addEventListener("pointerup", function (e) { e.preventDefault(); touch[dir] = false; });
    btn.addEventListener("pointerleave", function () { touch[dir] = false; });
    btn.addEventListener("pointercancel", function () { touch[dir] = false; });
  });

  els.btnPlay.addEventListener("click", startGame);
  els.btnRetry.addEventListener("click", startGame);
  els.btnResume.addEventListener("click", togglePause);
  els.btnPauseNew.addEventListener("click", startGame);
  els.pause.addEventListener("click", togglePause);

  els.mute.setAttribute("aria-pressed", String(S.isMuted()));
  els.mute.classList.toggle("is-muted", S.isMuted());
  els.mute.addEventListener("click", function () {
    var m = S.toggle();
    els.mute.setAttribute("aria-pressed", String(m));
    els.mute.classList.toggle("is-muted", m);
    if (!m) { S.ensure(); S.unlock(); }
  });
})();
