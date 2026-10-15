/* =====================================================================
   Navegación "Atrás" compartida + botón de pantalla completa + reserva de espacio.
   - Cualquier elemento con [data-back] intenta volver a la página anterior;
     si no hay historial (p. ej. se abrió en una pestaña nueva), navega a
     la ruta indicada en data-menu.
   - En las páginas de juego (con .mg-nav) se agrega un botón para alternar
     pantalla completa.
   - Mide la altura real de la barra y expone --navH / --navH-safe en :root
     para que las páginas reserven el espacio y la barra no tape contenido.
   ===================================================================== */
(function () {
  "use strict";

  function goBack(e) {
    e.preventDefault();
    var el = e.currentTarget;
    var menu = el.getAttribute("data-menu");
    var direct = el.getAttribute("data-direct") !== null;
    var here = location.href;

    if (direct) {
      if (menu) location.href = menu;
      else window.history.back();
      return;
    }

    if (window.history.length > 1) {
      window.history.back();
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

  // --------------------- Exponer --navH / --navH-safe ---------------------
  function exposeNavHeight() {
    var nav = document.querySelector(".mg-nav");
    if (!nav) return;
    var h = nav.offsetHeight;
    if (h > 0) {
      document.documentElement.style.setProperty("--navH", h + "px");
      var safeTop = 0;
      try {
        var cs = getComputedStyle(nav);
        var pt = cs.getPropertyValue("padding-top").trim();
        if (pt) safeTop = parseFloat(pt) || 0;
      } catch (e) {}
      document.documentElement.style.setProperty("--navH-safe", (h + safeTop) + "px");
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", exposeNavHeight);
  } else {
    exposeNavHeight();
  }
  window.addEventListener("resize", exposeNavHeight);
  window.addEventListener("orientationchange", function () {
    setTimeout(exposeNavHeight, 100);
  });

  // --------------------- Botón de pantalla completa ---------------------
  var nav = document.querySelector(".mg-nav");
  if (nav && !nav.querySelector(".mg-fs")) {
    var fsBtn = document.createElement("button");
    fsBtn.type = "button";
    fsBtn.className = "mg-back mg-back--ghost mg-fs";
    fsBtn.setAttribute("aria-label", "Pantalla completa");
    fsBtn.setAttribute("title", "Pantalla completa");

    var isFs = function () {
      return !!(
        document.fullscreenElement ||
        document.webkitFullscreenElement ||
        document.msFullscreenElement
      );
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
          if (exit) exit.call(el);
        }
      } catch (e) { /* noop */ }
    });

    document.addEventListener("fullscreenchange", refresh);
    document.addEventListener("webkitfullscreenchange", refresh);
    refresh();
    nav.appendChild(fsBtn);
  }
})();