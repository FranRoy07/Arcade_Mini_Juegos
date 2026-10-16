/* =====================================================================
   Navegación flotante ☰ + panel (Volver / Menú / Pantalla completa)
   - Transforma el <nav class="mg-nav"> existente (que trae botones [data-back] y <a> al menú)
   - Crea botón ☰ y panel; expone --navH / --navH-safe (valor chico)
   - Auto-atenúa el botón a los 3s sin interacción
   ===================================================================== */
(function () {
  "use strict";

  // ---------- Helpers ----------
  function setNavH(h) {
    document.documentElement.style.setProperty("--navH", h + "px");
    document.documentElement.style.setProperty("--navH-safe", (h + 8) + "px");
  }

  // ---------- Lógica "Atrás" ----------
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

  // ---------- Construcción del UI flotante ----------
  function buildFloatingNav() {
    var nav = document.querySelector(".mg-nav");
    if (!nav) return;

    // Recolectar botones existentes (Atrás + Menú)
    var existingBtns = Array.prototype.slice.call(nav.querySelectorAll("[data-back], a[href]"));
    var backBtn = null, menuBtn = null;
    existingBtns.forEach(function (el) {
      if (el.hasAttribute("data-back")) backBtn = el;
      else if (el.tagName === "A") menuBtn = el;
    });

    // Limpiar nav
    nav.innerHTML = "";

    // Botón ☰
    var toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "mg-menu__toggle";
    toggle.setAttribute("aria-label", "Menú de navegación");
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-controls", "mg-menu-panel");
    toggle.textContent = "\u2630"; // ☰
    nav.appendChild(toggle);

    // Panel
    var panel = document.createElement("div");
    panel.id = "mg-menu-panel";
    panel.className = "mg-menu__panel";
    panel.setAttribute("role", "menu");
    nav.appendChild(panel);

    // Ítem: Volver (reusa lógica data-back)
    if (backBtn) {
      var itemBack = document.createElement("button");
      itemBack.type = "button";
      itemBack.className = "mg-menu__item mg-menu__item--primary";
      itemBack.setAttribute("role", "menuitem");
      itemBack.textContent = backBtn.textContent.replace(/^\s*[←↩]\s*/, "") || "Volver";
      itemBack.setAttribute("data-back", "");
      itemBack.setAttribute("data-menu", backBtn.getAttribute("data-menu") || "");
      if (backBtn.hasAttribute("data-direct")) itemBack.setAttribute("data-direct", "");
      itemBack.addEventListener("click", function (e) {
        goBack(e);
        closePanel();
      });
      panel.appendChild(itemBack);
    }

    // Ítem: Menú de juegos
    if (menuBtn) {
      var itemMenu = document.createElement("a");
      itemMenu.className = "mg-menu__item";
      itemMenu.setAttribute("role", "menuitem");
      itemMenu.href = menuBtn.href;
      itemMenu.textContent = "Menú de juegos";
      itemMenu.addEventListener("click", closePanel);
      panel.appendChild(itemMenu);
    } else {
      // Fallback
      var itemMenu2 = document.createElement("a");
      itemMenu2.className = "mg-menu__item";
      itemMenu2.setAttribute("role", "menuitem");
      itemMenu2.href = "../../index.html";
      itemMenu2.textContent = "Menú de juegos";
      itemMenu2.addEventListener("click", closePanel);
      panel.appendChild(itemMenu2);
    }

    // Separador
    var divider = document.createElement("div");
    divider.className = "mg-menu__divider";
    divider.setAttribute("role", "separator");
    panel.appendChild(divider);

    // Ítem: Pantalla completa (inyectado dinámicamente)
    var fsBtn = document.createElement("button");
    fsBtn.type = "button";
    fsBtn.className = "mg-menu__item mg-fs";
    fsBtn.setAttribute("role", "menuitem");
    fsBtn.setAttribute("aria-label", "Pantalla completa");
    panel.appendChild(fsBtn);

    var isFs = function () {
      return !!(
        document.fullscreenElement ||
        document.webkitFullscreenElement ||
        document.msFullscreenElement
      );
    };
    var refreshFs = function () {
      fsBtn.textContent = isFs() ? "\u2715 Salir" : "\u25C6 Pantalla completa";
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
      closePanel();
    });
    document.addEventListener("fullscreenchange", refreshFs);
    document.addEventListener("webkitfullscreenchange", refreshFs);
    refreshFs();

    // Ítem opcional: Pausa (si la página tiene #btn-pause)
    var pauseBtn = document.getElementById("btn-pause");
    if (pauseBtn) {
      var divider2 = document.createElement("div");
      divider2.className = "mg-menu__divider";
      divider2.setAttribute("role", "separator");
      panel.appendChild(divider2);

      var itemPause = document.createElement("button");
      itemPause.type = "button";
      itemPause.className = "mg-menu__item";
      itemPause.setAttribute("role", "menuitem");
      itemPause.textContent = "Pausa";
      itemPause.addEventListener("click", function () {
        pauseBtn.click();
        closePanel();
      });
      panel.appendChild(itemPause);
    }

    // ---------- Toggle panel ----------
    function openPanel() {
      panel.classList.add("is-open");
      toggle.setAttribute("aria-expanded", "true");
      scheduleDim();
    }
    function closePanel() {
      panel.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
      scheduleDim();
    }
    function togglePanel() {
      if (panel.classList.contains("is-open")) closePanel();
      else openPanel();
    }

    toggle.addEventListener("click", togglePanel);

    // Cerrar al tocar fuera
    document.addEventListener("click", function (e) {
      if (panel.classList.contains("is-open") &&
          !nav.contains(e.target)) {
        closePanel();
      }
    });
    // Cerrar con Escape
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && panel.classList.contains("is-open")) {
        closePanel();
      }
    });

    // ---------- Auto-dim ----------
    var dimTimer = null;
    function scheduleDim() {
      if (dimTimer) clearTimeout(dimTimer);
      toggle.classList.remove("is-dimmed");
      dimTimer = setTimeout(function () {
        if (!panel.classList.contains("is-open")) {
          toggle.classList.add("is-dimmed");
        }
      }, 3000);
    }
    // Reactivar al interactuar
    nav.addEventListener("pointerover", scheduleDim);
    nav.addEventListener("focusin", scheduleDim);
    scheduleDim();

    // Exponer --navH (valor chico: solo el botón)
    setNavH(48); // altura aproximada del botón + gap
  }

  // ---------- Init ----------
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", buildFloatingNav);
  } else {
    buildFloatingNav();
  }
})();