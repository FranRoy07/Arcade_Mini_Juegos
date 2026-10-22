/* =====================================================================
   ARCADE · Utilidades compartidas por los minijuegos
   ---------------------------------------------------------------------
   Expone window.Arcade con:
     - utils   : clamp, rand, randInt, prefersReducedMotion
     - storage : get/set/getNum con try-catch (localStorage)
     - sound   : sintetizador WebAudio + presets (jump, coin, hit, ...)
   Sin dependencias. Se puede usar desde cualquier juego.
   ===================================================================== */
(function () {
  "use strict";

  var Arcade = {};

  // ------------------------------ Utils ------------------------------
  Arcade.clamp = function (v, a, b) { return v < a ? a : (v > b ? b : v); };
  Arcade.rand = function (a, b) { return a + Math.random() * (b - a); };
  Arcade.randInt = function (a, b) { return Math.floor(a + Math.random() * (b - a + 1)); };
  Arcade.pick = function (arr) { return arr[Math.floor(Math.random() * arr.length)]; };

  Arcade.prefersReducedMotion = function () {
    try {
      return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch (e) { return false; }
  };

  // Vibración en móviles (se ignora si el usuario pide menos movimiento).
  Arcade.vibrate = function (ms) {
    if (Arcade.prefersReducedMotion()) return;
    try {
      if (navigator.vibrate) navigator.vibrate(ms || 20);
    } catch (e) { /* noop */ }
  };

  // ----------------------------- Storage -----------------------------
  Arcade.storage = {
    get: function (key, def) {
      try {
        var v = window.localStorage.getItem(key);
        return v === null ? (def === undefined ? null : def) : v;
      } catch (e) { return def === undefined ? null : def; }
    },
    set: function (key, val) {
      try { window.localStorage.setItem(key, String(val)); } catch (e) { /* noop */ }
    },
    getNum: function (key, def) {
      var raw = Arcade.storage.get(key, null);
      var n = parseFloat(raw);
      return isNaN(n) ? def : n;
    }
  };

  // ------------------------------ Sonido -------------================
  var ctx = null;
  var muted = Arcade.storage.get("arcade_muted", "0") === "1";

  function ensure() {
    if (ctx) return ctx;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    } catch (e) { ctx = null; }
    return ctx;
  }

  function unlock() {
    var c = ensure();
    if (c && c.state === "suspended") { try { c.resume(); } catch (e) {} }
  }

  function tone(freq, dur, type, vol, when) {
    if (muted) return;
    var c = ensure();
    if (!c) return;
    try {
      var t0 = c.currentTime + (when || 0);
      var o = c.createOscillator();
      var g = c.createGain();
      o.type = type || "square";
      o.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(vol || 0.05, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(c.destination);
      o.start(t0); o.stop(t0 + dur + 0.02);
    } catch (e) { /* noop */ }
  }

  function sweep(f0, f1, dur, type, vol) {
    if (muted) return;
    var c = ensure();
    if (!c) return;
    try {
      var t0 = c.currentTime;
      var o = c.createOscillator();
      var g = c.createGain();
      o.type = type || "sawtooth";
      o.frequency.setValueAtTime(f0, t0);
      o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t0 + dur);
      g.gain.setValueAtTime(vol || 0.06, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(c.destination);
      o.start(t0); o.stop(t0 + dur + 0.02);
    } catch (e) { /* noop */ }
  }

  Arcade.sound = {
    ensure: ensure,
    unlock: unlock,
    tone: tone,
    sweep: sweep,
    isMuted: function () { return muted; },
    setMuted: function (m) {
      muted = !!m;
      Arcade.storage.set("arcade_muted", muted ? "1" : "0");
    },
    toggle: function () { Arcade.sound.setMuted(!muted); return muted; },

    // Presets
    jump: function () { tone(520, 0.12, "square", 0.05); },
    coin: function () { tone(880, 0.08, "square", 0.05); tone(1320, 0.12, "square", 0.045, 0.06); },
    hit: function () { sweep(220, 70, 0.28, "sawtooth", 0.09); },
    power: function () { tone(440, 0.1, "triangle", 0.06); tone(660, 0.12, "triangle", 0.06, 0.08); tone(990, 0.16, "triangle", 0.06, 0.16); },
    blip: function () { tone(600, 0.06, "square", 0.04); },
    over: function () { tone(300, 0.18, "sawtooth", 0.08); tone(200, 0.22, "sawtooth", 0.08, 0.13); tone(120, 0.4, "sawtooth", 0.08, 0.28); },
    win: function () { tone(660, 0.12, "square", 0.06); tone(880, 0.12, "square", 0.06, 0.12); tone(1180, 0.22, "square", 0.06, 0.24); },
    tick: function () { tone(420, 0.05, "square", 0.03); },
    pop: function () { tone(300, 0.07, "triangle", 0.06); }
  };

  // ------------------------------ Toast ------------------------------
  // Aviso flotante reutilizable (offline listo, nueva versión, instalado...).
  // Inyecta sus estilos una sola vez para no tocar el CSS de cada página.
  function injectUiStyles() {
    if (document.getElementById("arcade-ui-style")) return;
    var s = document.createElement("style");
    s.id = "arcade-ui-style";
    s.textContent =
      ".arcade-toast{position:fixed;left:50%;bottom:22px;transform:translateX(-50%) translateY(20px);" +
      "z-index:2147483000;display:flex;align-items:center;gap:14px;max-width:min(92vw,440px);" +
      "padding:12px 16px;border-radius:14px;background:#0e1326;color:#eef1ff;" +
      "border:1px solid rgba(255,255,255,.16);box-shadow:0 12px 40px rgba(0,0,0,.5);" +
      'font:600 14px/1.3 system-ui,"Segoe UI",Roboto,Arial,sans-serif;opacity:0;' +
      "pointer-events:none;transition:opacity .3s ease,transform .3s ease}" +
      ".arcade-toast.is-show{opacity:1;transform:translateX(-50%) translateY(0);pointer-events:auto}" +
      ".arcade-toast__msg{flex:1 1 auto}" +
      ".arcade-toast__action{flex:0 0 auto;border:0;border-radius:9px;padding:8px 13px;" +
      "background:#00e5ff;color:#04121a;font:700 13px/1 system-ui,sans-serif;cursor:pointer}" +
      ".arcade-toast__action:hover{filter:brightness(1.08)}" +
      "@media (prefers-reduced-motion: reduce){.arcade-toast{transition:none}}";
    document.head.appendChild(s);
  }

  Arcade.toast = function (message, opts) {
    opts = opts || {};
    try {
      injectUiStyles();
      var el = document.createElement("div");
      el.className = "arcade-toast";
      el.setAttribute("role", "status");

      var msg = document.createElement("span");
      msg.className = "arcade-toast__msg";
      msg.textContent = message;
      el.appendChild(msg);

      var closed = false;
      function close() {
        if (closed) return;
        closed = true;
        el.classList.remove("is-show");
        setTimeout(function () {
          if (el.parentNode) el.parentNode.removeChild(el);
        }, 320);
      }

      if (opts.actionLabel) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "arcade-toast__action";
        b.textContent = opts.actionLabel;
        b.addEventListener("click", function () {
          if (typeof opts.onAction === "function") { try { opts.onAction(); } catch (e) {} }
          close();
        });
        el.appendChild(b);
      }

      document.body.appendChild(el);
      requestAnimationFrame(function () { el.classList.add("is-show"); });

      var dur = opts.duration === undefined ? 3200 : opts.duration;
      if (dur > 0) setTimeout(close, dur);
      return close;
    } catch (e) { return function () {}; }
  };

  // ----------------------------- Modal --------------------------------
  // Accesibilidad para los overlays/modales de los juegos. Al abrir:
  //   - role="dialog", aria-modal y aria-label (texto del título del diálogo)
  //   - el fondo queda "inert": no enfocable, no clickeable, oculto para SR
  //     (excepto la nav flotante .mg-nav, que sigue siendo utilizable)
  //   - el foco salta al primer control del diálogo
  // Al cerrar se restaura el inert y el foco vuelve a quien lo abrió.
  //
  // Uso directo: A.modal.open(overlayEl) / A.modal.close(overlayEl)
  // Automático (autoInit): busca elementos cuyo id o clase contenga
  // "overlay"/"modal" (sin candidatos anidados) y los modaliza solos
  // cuando se muestran u ocultan, vía MutationObserver sobre cada nodo.
  // Los diálogos de resultado (id ...-over / overlay / modal) reciben
  // además aria-live="polite" para anunciar sus cambios de texto.
  // El overlay debe mostrarse (quitarle la clase hidden) ANTES de open().
  (function () {
    var BG_SKIP = { SCRIPT: 1, STYLE: 1, LINK: 1, META: 1, TITLE: 1, NOSCRIPT: 1, IFRAME: 1 };
    var BG_KEEP = ".mg-nav, .arcade-toast";
    var SEL = '[id*="overlay"], [class*="overlay"], [id*="modal"], [class*="modal"]';
    var current = null;

    function collectBackground(overlay) {
      var out = [];
      (function walk(node) {
        var kids = node.children;
        for (var i = 0; i < kids.length; i++) {
          var el = kids[i];
          if (BG_SKIP[el.tagName] || el === overlay) continue;
          if (el.matches && el.matches(BG_KEEP)) continue;
          if (el.contains && el.contains(overlay)) { walk(el); continue; }
          out.push(el);
        }
      })(document.body);
      return out;
    }

    function open(overlay, focusEl) {
      if (!overlay) return;
      if (current && current !== overlay) close(current);
      if (current === overlay) return;
      try {
        lastFocus = document.activeElement;
        if (!overlay.hasAttribute("role")) overlay.setAttribute("role", "dialog");
        overlay.setAttribute("aria-modal", "true");
        if (!overlay.hasAttribute("aria-labelledby")) {
          var title = overlay.querySelector("h1, h2, h3");
          if (title && title.textContent.trim()) overlay.setAttribute("aria-label", title.textContent.trim());
        }
        var bg = collectBackground(overlay);
        overlay.__arcadeBg = bg;
        for (var i = 0; i < bg.length; i++) bg[i].inert = true;
        current = overlay;
        var f = focusEl || overlay.querySelector("button, [href], input, select, textarea, [tabindex]");
        if (f && f.focus) f.focus();
      } catch (e) { /* noop */ }
    }

    function close(overlay) {
      if (!overlay || !overlay.__arcadeBg) return; // nunca abierto por A.modal
      try {
        var bg = overlay.__arcadeBg;
        overlay.__arcadeBg = null;
        for (var i = 0; i < bg.length; i++) bg[i].inert = false;
        if (current === overlay) current = null;
        if (lastFocus && lastFocus.focus && document.contains(lastFocus)) lastFocus.focus();
        lastFocus = null;
      } catch (e) { /* noop */ }
    }

    var lastFocus = null;

    Arcade.modal = {
      open: open,
      close: close,
      isOpen: function () { return current !== null; }
    };

    // Auto-conexión: detecta diálogos y sincroniza con su visibilidad.
    function autoInit() {
      try {
        if (!document.body || document.body.__arcadeModalAuto) return;
        document.body.__arcadeModalAuto = true;

        var all = document.querySelectorAll(SEL);
        var cands = [];
        for (var i = 0; i < all.length; i++) {
          var el = all[i], p = el.parentElement, nested = false;
          while (p && p !== document.body) {
            if (p.matches && p.matches(SEL)) { nested = true; break; }
            p = p.parentElement;
          }
          if (!nested) cands.push(el);
        }
        if (!cands.length) return;

        // Diálogos de resultado → anunciar cambios de texto.
        for (var j = 0; j < cands.length; j++) {
          var id = cands[j].id || "";
          if (id === "overlay" || id === "modal" || /-over$/.test(id)) {
            cands[j].setAttribute("aria-live", "polite");
          }
        }

        function visible(el) { return el.getClientRects().length > 0; }

        function sync() {
          var top = null;
          for (var a = 0; a < cands.length; a++) if (visible(cands[a])) top = cands[a];
          for (var b = 0; b < cands.length; b++) {
            if (cands[b] === top) open(cands[b]);
            else close(cands[b]);
          }
        }

        var mo = new MutationObserver(sync);
        for (var k = 0; k < cands.length; k++) {
          mo.observe(cands[k], { attributes: true, attributeFilter: ["class", "hidden", "style"] });
        }
        sync();
      } catch (e) { /* noop */ }
    }

    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", autoInit);
    else autoInit();
  })();

  window.Arcade = Arcade;

  // ------------------------------ PWA --------------------------------
  // Registra el service worker (offline + instalación) y da feedback al usuario.
  // Solo aplica servido por http/https (en file:// no está disponible).
  (function pwa() {
    try {
      initInstall();

      if (!("serviceWorker" in navigator)) return;
      if (location.protocol !== "http:" && location.protocol !== "https:") return;
      var script = document.currentScript;
      if (!script || !script.src) return;
      var swUrl = new URL("../sw.js", script.src);

      var noticeShown = false;
      function offlineReady() {
        if (noticeShown) return;
        noticeShown = true;
        try {
          if (sessionStorage.getItem("arcade_offline_notice") === "1") return;
          sessionStorage.setItem("arcade_offline_notice", "1");
        } catch (e) {}
        Arcade.toast("Listo para usar sin conexión", { duration: 3000 });
      }

      function promptReload() {
        Arcade.toast("Nueva versión disponible", {
          actionLabel: "Recargar",
          duration: 0,
          onAction: function () { location.reload(); }
        });
      }

      function watchUpdates(reg) {
        if (reg.waiting && navigator.serviceWorker.controller) promptReload();
        reg.addEventListener("updatefound", function () {
          var nw = reg.installing;
          if (!nw) return;
          nw.addEventListener("statechange", function () {
            if (nw.state === "installed" && navigator.serviceWorker.controller) promptReload();
          });
        });
      }

      navigator.serviceWorker.register(swUrl.href).then(function (reg) {
        watchUpdates(reg);
        navigator.serviceWorker.ready.then(offlineReady).catch(function () {});
      }).catch(function () { /* noop */ });
    } catch (e) { /* noop */ }
  })();

  // ------------------------- Botón "Instalar app" --------------------
  // Solo se muestra si el navegador dispara beforeinstallprompt (no en iOS).
  function initInstall() {
    var btn = document.getElementById("install-btn");
    if (!btn) return;

    function isStandalone() {
      try {
        return (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) ||
          window.navigator.standalone === true;
      } catch (e) { return false; }
    }

    if (isStandalone()) { btn.hidden = true; return; }

    var deferred = null;
    window.addEventListener("beforeinstallprompt", function (e) {
      e.preventDefault();
      deferred = e;
      btn.hidden = false;
    });

    btn.addEventListener("click", function () {
      if (!deferred) {
        Arcade.toast("Para instalar, usá el menú del navegador", { duration: 3500 });
        return;
      }
      deferred.prompt();
      deferred.userChoice.then(function () {
        deferred = null;
        btn.hidden = true;
      }).catch(function () {});
    });

    window.addEventListener("appinstalled", function () {
      btn.hidden = true;
      Arcade.toast("¡App instalada!", { duration: 3000 });
    });
  }
})();
