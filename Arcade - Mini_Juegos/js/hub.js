/* =====================================================================
   HUB / ARCADE - Render dinámico de tarjetas
   Lee window.GAMES (js/games.js) y construye:
     - grilla con buscador + chips de categoría + orden
     - chip "Recientes" en la fila de filtros (usa arcade_recent)
     - récord de cada juego (si declara 'best')
   ===================================================================== */

document.addEventListener("DOMContentLoaded", function () {
  var grid = document.getElementById("games-grid");
  var soonGrid = document.getElementById("soon-grid");
  var searchInput = document.getElementById("search");
  var searchClear = document.getElementById("search-clear");
  var filtersEl = document.getElementById("filters");
  var sortEl = document.getElementById("sort");
  var countEl = document.getElementById("games-count");
  var emptyMsg = document.getElementById("empty-msg");
  var toolbar = document.querySelector(".toolbar");

  if (!grid || !soonGrid) return;

  var games = Array.isArray(window.GAMES) ? window.GAMES : [];
  var playable = games.filter(function (g) { return !g.coming; });
  var coming = games.filter(function (g) { return g.coming; });

  var RECENT_KEY = "arcade_recent";
  var RECENT_MAX = 4;

  // --------------------------- localStorage ---------------------------
  function lsGet(key, def) {
    try {
      var v = window.localStorage.getItem(key);
      return v === null ? def : v;
    } catch (e) { return def; }
  }
  function lsSet(key, val) {
    try { window.localStorage.setItem(key, String(val)); } catch (e) { /* noop */ }
  }

  // ------------------------------ Estado ------------------------------
  var state = { query: "", category: "all", sort: "featured" };

  // ------------------------- Categorías únicas ------------------------
  var categories = [];
  playable.forEach(function (g) {
    if (g.category && categories.indexOf(g.category) === -1) categories.push(g.category);
  });

  function buildChips() {
    if (!filtersEl) return;
    // Chips: "Todos" + "Recientes" + categorías
    var chips = [
      { label: "Todos", value: "all" },
      { label: "Recientes", value: "recent" }
    ].concat(
      categories.map(function (c) { return { label: c, value: c }; })
    );
    filtersEl.innerHTML = "";
    chips.forEach(function (c) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "chip" + (state.category === c.value ? " is-active" : "");
      b.textContent = c.label;
      b.setAttribute("data-cat", c.value);
      b.addEventListener("click", function () {
        state.category = c.value;
        buildChips();
        applyAndRender();
      });
      filtersEl.appendChild(b);
    });
  }

  // ------------------------------ Récord ------------------------------
  function bestText(game) {
    if (!game.best || !game.best.key) return "";
    var raw = lsGet(game.best.key, null);
    var n = parseFloat(raw);
    if (isNaN(n) || n <= 0) return "";
    var label = game.best.label || "Récord";
    return label + ": " + n + (game.best.suffix || "");
  }

  // ------------------------------ Tarjeta -----------------------------
  function buildCard(game, opts) {
    opts = opts || {};
    var card = document.createElement(game.coming ? "article" : "a");
    card.className = "card" + (game.coming ? " card--soon" : "");
    card.style.setProperty("--accent", game.accent || "#00e5ff");

    if (!game.coming && game.path) {
      card.setAttribute("href", game.path);
      card.setAttribute("aria-label", "Jugar a " + game.title);
      card.addEventListener("click", function () { markRecent(game.id); });
    }

    var media = game.thumb
      ? '<img class="card__img" src="' + game.thumb + '" alt="' + game.title + '" loading="lazy">'
      : '<span class="card__glyph" aria-hidden="true">' + (game.icon || "★") + "</span>";

    var tags = (game.tags || [])
      .map(function (t) { return '<span class="tag">' + t + "</span>"; })
      .join("");

    var rec = bestText(game);
    var recHtml = rec ? '<p class="card__record">' + rec + "</p>" : "";

    card.innerHTML =
      '<div class="card__media">' +
        media +
        '<span class="card__badge">' + (game.coming ? "Próximamente" : "Jugar") + "</span>" +
      "</div>" +
      '<div class="card__body">' +
        '<h3 class="card__title">' + game.title + "</h3>" +
        '<p class="card__desc">' + game.description + "</p>" +
        '<div class="card__tags">' + tags + "</div>" +
        recHtml +
      "</div>";

    return card;
  }

  // --------------------------- Filtrar / ordenar ----------------------
  function matchesQuery(g) {
    if (!state.query) return true;
    var q = state.query;
    return (
      g.title.toLowerCase().indexOf(q) !== -1 ||
      g.description.toLowerCase().indexOf(q) !== -1 ||
      (g.category || "").toLowerCase().indexOf(q) !== -1 ||
      (g.tags || []).join(" ").toLowerCase().indexOf(q) !== -1
    );
  }

  function applyFilters() {
    var list = playable.filter(function (g) {
      if (state.category === "recent") {
        var recents = readRecent();
        return recents.indexOf(g.id) !== -1;
      }
      var okCat = state.category === "all" || g.category === state.category;
      return okCat && matchesQuery(g);
    });

    if (state.sort === "az") {
      list.sort(function (a, b) { return a.title.localeCompare(b.title); });
    } else if (state.sort === "category") {
      list.sort(function (a, b) {
        var c = (a.category || "").localeCompare(b.category || "");
        return c !== 0 ? c : a.title.localeCompare(b.title);
      });
    }
    return list;
  }

  function render(list) {
    grid.innerHTML = "";
    if (countEl) countEl.textContent = String(list.length);
    if (emptyMsg) emptyMsg.hidden = list.length !== 0;
    if (list.length === 0) return;
    list.forEach(function (g) { grid.appendChild(buildCard(g)); });
  }

  function applyAndRender() {
    render(applyFilters());
  }

  // ------------------------------ Recientes ---------------------------
  function readRecent() {
    var raw = lsGet(RECENT_KEY, null);
    if (!raw) return [];
    var ids = raw.split(",").filter(Boolean);
    // Sólo ids que sigan siendo juegos jugables.
    return ids.filter(function (id) {
      return playable.some(function (g) { return g.id === id; });
    });
  }

  function markRecent(id) {
    var ids = readRecent().filter(function (x) { return x !== id; });
    ids.unshift(id);
    lsSet(RECENT_KEY, ids.slice(0, RECENT_MAX).join(","));
  }

  // ------------------------------ Buscador ----------------------------
  function syncClear() {
    if (searchClear) searchClear.hidden = !state.query;
  }

  if (searchInput) {
    searchInput.addEventListener("input", function () {
      state.query = searchInput.value.trim().toLowerCase();
      syncClear();
      applyAndRender();
    });
  }

  if (searchClear) {
    searchClear.addEventListener("click", function () {
      searchInput.value = "";
      state.query = "";
      syncClear();
      applyAndRender();
      searchInput.focus();
    });
  }

  document.addEventListener("keydown", function (e) {
    var tag = (e.target && e.target.tagName) || "";
    var typing = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
    if (e.key === "/" && !typing) {
      e.preventDefault();
      if (searchInput) searchInput.focus();
    } else if (e.key === "Escape" && searchInput && document.activeElement === searchInput) {
      searchInput.value = "";
      state.query = "";
      syncClear();
      applyAndRender();
    }
  });

  if (sortEl) {
    sortEl.addEventListener("click", function (e) {
      var btn = e.target && e.target.closest ? e.target.closest("[data-sort]") : null;
      if (!btn || !sortEl.contains(btn)) return;
      state.sort = btn.getAttribute("data-sort");
      Array.prototype.forEach.call(sortEl.querySelectorAll("[data-sort]"), function (b) {
        b.classList.toggle("is-active", b === btn);
      });
      applyAndRender();
    });
  }

  // ------------------- Sticky toolbar shadow on scroll ----------------
  if (toolbar) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        toolbar.classList.toggle("is-stuck", entry.intersectionRatio < 1);
      });
    }, { rootMargin: "-1px 0px 0px 0px", threshold: [1] });
    var sentinel = document.createElement("div");
    sentinel.style.height = "1px";
    sentinel.style.marginTop = "-1px";
    sentinel.style.visibility = "hidden";
    document.body.insertBefore(sentinel, document.body.firstChild);
    observer.observe(sentinel);
  }

  // ------------------------------- Init -------------------------------
  buildChips();
  coming.forEach(function (g) { soonGrid.appendChild(buildCard(g)); });
  applyAndRender();

  // --------------------------- Toggle de sonido -----------------------
  var soundBtn = document.getElementById("sound-toggle");
  if (soundBtn && window.Arcade && Arcade.sound) {
    var refreshSound = function () {
      var m = Arcade.sound.isMuted();
      soundBtn.textContent = "Sonido: " + (m ? "OFF" : "ON");
      soundBtn.classList.toggle("is-off", m);
    };
    soundBtn.addEventListener("click", function () {
      Arcade.sound.unlock();
      Arcade.sound.toggle();
      refreshSound();
    });
    refreshSound();
  }
});