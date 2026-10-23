/* =====================================================================
   SERVICE WORKER — Mini Juegos Arcade (PWA)
   ---------------------------------------------------------------------
   Precarga TODA la app para que funcione sin conexión.
   Estrategia:
     - install  : precarga resiliente (si un archivo falla, no rompe el SW)
     - activate : borra cachés viejas y toma el control
     - fetch    : navegación = red primero (fallback offline al hub);
                  estáticos  = caché primero con relleno en segundo plano.

   IMPORTANTE: al modificar archivos de la app, subí el número de VERSION
   (por ej. "arcade-v1" -> "arcade-v2") para que los usuarios reciban
   los cambios.
   ===================================================================== */

var VERSION = "arcade-v30";
var CACHE = VERSION;

var ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",

  // Estilos y scripts compartidos
  "./css/hub.css",
  "./css/volver.css",
  "./js/arcade.js",
  "./js/games.js",
  "./js/hub.js",
  "./js/nav.js",

  // Marca e íconos
  "./assets/favicon.svg",
  "./assets/icon-192.png",
  "./assets/icon-512.png",
  "./assets/icon-maskable-512.png",
  "./assets/apple-touch-icon.png",
  "./assets/og-image.png",
  "./assets/screenshots/hub-wide.png",
  "./assets/screenshots/hub-narrow.png",

  // Miniaturas del hub
  "./assets/thumbs/2048.svg",
  "./assets/thumbs/ahorcado.svg",
  "./assets/thumbs/aleteo.svg",
  "./assets/thumbs/atrapa.svg",
  "./assets/thumbs/blackjack.svg",
  "./assets/thumbs/breakout.svg",
  "./assets/thumbs/buscaminas.svg",
  "./assets/thumbs/conecta4.svg",
  "./assets/thumbs/cocina.svg",
  "./assets/thumbs/damas.svg",
  "./assets/thumbs/golf.svg",
  "./assets/thumbs/memoria.png",
  "./assets/thumbs/penales.svg",
  "./assets/thumbs/plataforma.jpg",
  "./assets/thumbs/pong.svg",
  "./assets/thumbs/simon.svg",
  "./assets/thumbs/snake.svg",
  "./assets/thumbs/stickrun.svg",
  "./assets/thumbs/tateti.svg",
  "./assets/thumbs/trivia.png",

  // 2048
  "./games/2048/index.html",
  "./games/2048/juego2048.css",
  "./games/2048/juego2048.js",

  // Ahorcado
  "./games/ahorcado/index.html",
  "./games/ahorcado/ahorcado.css",
  "./games/ahorcado/ahorcado.js",

  // Blackjack
  "./games/blackjack/index.html",
  "./games/blackjack/blackjack.css",
  "./games/blackjack/blackjack.js",

  // Atrapa al Topo
  "./games/atrapa/index.html",
  "./games/atrapa/atrapa.css",
  "./games/atrapa/atrapa.js",

  // Breakout
  "./games/breakout/index.html",
  "./games/breakout/breakout.css",
  "./games/breakout/breakout.js",

  // Buscaminas
  "./games/buscaminas/index.html",
  "./games/buscaminas/buscaminas.css",
  "./games/buscaminas/buscaminas.js",

  // Cocina
  "./games/cocina/index.html",
  "./games/cocina/cocina.css",
  "./games/cocina/cocina.js",

  // Penales
  "./games/penales/index.html",
  "./games/penales/penales.css",
  "./games/penales/penales.js",

  // Aleteo
  "./games/aleteo/index.html",
  "./games/aleteo/aleteo.css",
  "./games/aleteo/aleteo.js",

  // Golf
  "./games/golf/index.html",
  "./games/golf/golf.css",
  "./games/golf/golf.js",

  // Conecta 4
  "./games/conecta4/index.html",
  "./games/conecta4/conecta4.css",
  "./games/conecta4/conecta4.js",

  // Damas
  "./games/damas/index.html",
  "./games/damas/damas.css",
  "./games/damas/damas.js",

  // Memoria (hub + modos)
  "./games/memoria/index.html",
  "./games/memoria/memoria.css",
  "./games/memoria/memoria.js",
  "./games/memoria/memoria-core.js",
  "./games/memoria/logo.png",
  "./games/memoria/numeros/index.html",
  "./games/memoria/numeros/memoria-numeros.css",
  "./games/memoria/numeros/memoria-numeros.js",
  "./games/memoria/numeros/logo.png",
  "./games/memoria/imagenes-sonidos/index.html",
  "./games/memoria/imagenes-sonidos/memoria-imagenes.css",
  "./games/memoria/imagenes-sonidos/memoria-imagenes.js",
  "./games/memoria/imagenes-sonidos/images/1.png",
  "./games/memoria/imagenes-sonidos/images/2.png",
  "./games/memoria/imagenes-sonidos/images/3.png",
  "./games/memoria/imagenes-sonidos/images/4.png",
  "./games/memoria/imagenes-sonidos/images/5.png",
  "./games/memoria/imagenes-sonidos/images/6.png",
  "./games/memoria/imagenes-sonidos/images/7.png",
  "./games/memoria/imagenes-sonidos/images/8.png",
  "./games/memoria/imagenes-sonidos/images/logo.png",
  "./games/memoria/imagenes-sonidos/sounds/click.wav",
  "./games/memoria/imagenes-sonidos/sounds/lose.wav",
  "./games/memoria/imagenes-sonidos/sounds/right.wav",
  "./games/memoria/imagenes-sonidos/sounds/win.wav",
  "./games/memoria/imagenes-sonidos/sounds/wrong.wav",

  // Caza Estrellas (Phaser)
  "./games/plataforma/index.html",
  "./games/plataforma/plataforma.css",
  "./games/plataforma/src/phaser.min.js",
  "./games/plataforma/src/plataforma.js",
  "./games/plataforma/assets/bomb.png",
  "./games/plataforma/assets/dude.png",
  "./games/plataforma/assets/platform.png",
  "./games/plataforma/assets/sky.png",
  "./games/plataforma/assets/star.png",

  // Pong
  "./games/pong/index.html",
  "./games/pong/pong.css",
  "./games/pong/pong.js",

  // Snake
  "./games/snake/index.html",
  "./games/snake/snake.css",
  "./games/snake/snake.js",

  // Simón Dice
  "./games/simon/index.html",
  "./games/simon/simon.css",
  "./games/simon/simon.js",

  // Stickrun
  "./games/stickrun/index.html",
  "./games/stickrun/stickrun.css",
  "./games/stickrun/stickrun.js",

  // Tres en Raya
  "./games/tateti/index.html",
  "./games/tateti/tateti.css",
  "./games/tateti/tateti.js",

  // Trivia
  "./games/trivia/index.html",
  "./games/trivia/trivia.css",
  "./games/trivia/trivia.js",
  "./games/trivia/questions-and-answers.js",
  "./games/trivia/assets/fonts/DepartureMono-Regular.woff2",
  "./games/trivia/assets/icon/idea.png"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return Promise.all(
        ASSETS.map(function (url) {
          return cache.add(new Request(url, { cache: "reload" })).catch(function () { return null; });
        })
      );
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.map(function (key) {
          if (key !== CACHE) return caches.delete(key);
        })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;

  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Navegación: red primero; si falla, lo cacheado o el hub.
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); }).catch(function () {});
        return res;
      }).catch(function () {
        return caches.match(req).then(function (r) {
          return r || caches.match("./index.html");
        });
      })
    );
    return;
  }

  // Estáticos: caché primero, relleno en segundo plano.
  event.respondWith(
    caches.match(req).then(function (cached) {
      if (cached) return cached;
      return fetch(req).then(function (res) {
        if (res && res.status === 200 && res.type === "basic") {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); }).catch(function () {});
        }
        return res;
      }).catch(function () { return cached; });
    })
  );
});
