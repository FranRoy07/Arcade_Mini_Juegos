/* =====================================================================
   Memoria · Imágenes y Sonidos — configuración del motor compartido
   Conserva los sonidos e imágenes originales (8 pares como tope).
   ===================================================================== */
(function () {
  "use strict";

  var sounds = {
    click: new Audio("./sounds/click.wav"),
    right: new Audio("./sounds/right.wav"),
    wrong: new Audio("./sounds/wrong.wav"),
    win: new Audio("./sounds/win.wav"),
    over: new Audio("./sounds/lose.wav")
  };
  sounds.win.volume = 0.7;
  sounds.over.volume = 0.7;

  var muted = false;

  function play(name) {
    if (muted) return;
    var s = sounds[name];
    if (!s) return;
    try { s.currentTime = 0; s.play(); } catch (e) { /* autoplay bloqueado */ }
  }

  var mute = {
    isMuted: function () { return muted; },
    toggle: function () { muted = !muted; return muted; }
  };

  var values = [];
  for (var i = 1; i <= 8; i++) values.push(i);

  window.MemoriaCore.create({
    values: values,
    pairsByDiff: { easy: 6, normal: 8, hard: 8 },
    timeByDiff: { easy: 40, normal: 30, hard: 20 },
    previewByDiff: { easy: 4000, normal: 3000, hard: 2000 },
    nivelBase: { easy: 60, normal: 45, hard: 35 },
    minLevelPairs: 4,
    maxLevelPairs: 8,
    storageKey: "memoria_img_best",
    globalBestKey: "memoria_best",
    frontHTML: function (v) { return '<img src="./images/' + v + '.png" alt="">'; },
    play: play,
    mute: mute
  });
})();
