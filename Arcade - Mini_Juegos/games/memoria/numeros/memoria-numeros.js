/* =====================================================================
   Memoria · Números — configuración del motor compartido
   6/8/12 pares · sonidos sintetizados · récords.
   ===================================================================== */
(function () {
  "use strict";

  var Arcade = window.Arcade || {};
  var sound = Arcade.sound || null;

  function play(name) {
    if (!sound) return;
    if (name === "click") sound.blip();
    else if (name === "right") sound.coin();
    else if (name === "wrong") {
      if (sound.tone) sound.tone(170, 0.14, "sawtooth", 0.05);
    } else if (name === "win") sound.win();
    else if (name === "over") sound.over();
  }

  var mute = {
    isMuted: function () { return sound ? sound.isMuted() : false; },
    toggle: function () {
      if (!sound) return false;
      sound.ensure();
      sound.unlock();
      return sound.toggle();
    }
  };

  var values = [];
  for (var i = 1; i <= 12; i++) values.push(i);

  window.MemoriaCore.create({
    values: values,
    pairsByDiff: { easy: 6, normal: 8, hard: 12 },
    timeByDiff: { easy: 45, normal: 30, hard: 55 },
    previewByDiff: { easy: 4000, normal: 3000, hard: 2000 },
    nivelBase: { easy: 60, normal: 45, hard: 30 },
    minLevelPairs: 4,
    maxLevelPairs: 12,
    storageKey: "memoria_num_best",
    globalBestKey: "memoria_best",
    frontHTML: function (v) { return String(v); },
    play: play,
    mute: mute
  });
})();
