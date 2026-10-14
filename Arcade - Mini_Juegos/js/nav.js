/* =====================================================================
   Navegación "Atrás" compartida + botón de pantalla completa.
   - Cualquier elemento con [data-back] intenta volver a la página anterior;
     si no hay historial (p. ej. se abrió en una pestaña nueva), navega a
     la ruta indicada en data-menu.
   - En las páginas de juego (con .mg-nav) se agrega un botón para alternar
     pantalla completa.
   ===================================================================== */
(function () {
  "use strict";

  function goBack(e) {
    e.preventDefault();
    var el = e.currentTarget;
    var menu = el.getAttribute("data-menu");
    var direct = el.getAttribute("data-direct") !== null;
    var here = location.href;

    // data-direct: siempre ir a la ruta lógica (p. ej. submodos de Memoria -> selector).
    if (direct) {
      if (menu) location.href = menu;
      else window.history.back();
      return;
    }

    if (window.history.length > 1) {
      window.history.back();
      // Si el historial no nos movió (pestaña nueva), mandamos al menú lógico.
      setTimeout(function () {
        if (location.href === here && menu) location.href = menu;
      }, 350);
    } else if (menu) {
      location.href = menu;
    }
  }

  var buttons = document.querySelectorAll("[data-back]");
  for (var i = 0; i < buttons.length; i++) {
    buttons[i].addEventListener("click", goBack);
  }

  // --------------------- Botón de pantalla completa ---------------------
  var nav = document.querySelector(".mg-nav");
  if (nav && !nav.querySelector(".mg-fs")) {
    var fsBtn = document.createElement("button");
    fsBtn.type = "button";
    fsBtn.className = "mg-back mg-back--ghost mg-fs";
    fsBtn.setAttribute("aria-label", "Pantalla completa");
    fsBtn.setAttribute("title", "Pantalla completa");

    var isFs = function () {
      return !!(document.fullscreenElement ||
                document.webkitFullscreenElement ||
                document.msFullscreenElement);
    };

    var refresh = function () {
      fsBtn.innerHTML = isFs() ? "&#10005; Salir" : "&#9974; Pantalla";
    };

    fsBtn.addEventListener("click", function () {
      try {
        if (!isFs()) {
          var el = document.documentElement;
          var req = el.requestFullscreen || el.webkitRequestFullscreen || el.msRequestFullscreen;
          if (req) req.call(el);
        } else {
          var exit = document.exitFullscreen || document.webkitExitFullscreen || document.msExitFullscreen;
          if (exit) exit.call(document);
        }
      } catch (e) { /* noop */ }
    });

    document.addEventListener("fullscreenchange", refresh);
    document.addEventListener("webkitfullscreenchange", refresh);
    refresh();
    nav.appendChild(fsBtn);
  }
})();
