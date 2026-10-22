/* =====================================================================
   CONFIGURACIÓN DE JUEGOS DEL ARCADE
   ---------------------------------------------------------------------
   Para AGREGAR un minijuego nuevo solo hay que añadir un objeto acá.
   El Hub lee este array y dibuja las tarjetas automáticamente.
   No hace falta tocar el HTML.

   Campos:
     id          -> identificador único
     title       -> nombre visible
     description -> texto corto de la tarjeta
     thumb       -> ruta a la miniatura (o null para usar 'icon')
     icon        -> glifo de respaldo si no hay thumb
     path        -> ruta al index.html del juego (null si es "próximamente")
     tags        -> etiquetas para el buscador
     category    -> categoría principal (para los chips de filtro del Hub)
     accent      -> color de acento de la tarjeta
     best        -> récord opcional { key, label, suffix } para mostrar en la tarjeta
     records     -> récords opcionales [{ key, label, suffix }] para el panel de Récords
     coming      -> true = tarjeta "Próximamente" (deshabilitada)
   ===================================================================== */

window.GAMES = [
  {
    id: "plataforma",
    title: "Caza Estrellas",
    description: "Plataformas 2D: recolectá estrellas, esquivá bombas y subí de ronda antes de que termine el tiempo.",
    thumb: "assets/thumbs/plataforma.jpg",
    icon: "★",
    path: "games/plataforma/index.html",
    tags: ["Plataforma", "Arcade", "Phaser"],
    category: "Plataformas",
    accent: "#00e5ff",
    best: { key: "plataforma_best", label: "Récord" }
  },
  {
    id: "stickrun",
    title: "Stickrun",
    description: "Huye del toro sin parar. Saltá y agachate para esquivar obstáculos. Si te alcanza, se terminó.",
    thumb: "assets/thumbs/stickrun.svg",
    icon: "▶",
    path: "games/stickrun/index.html",
    tags: ["Runner", "Reflejos", "Toro"],
    category: "Runner",
    accent: "#06d6a0",
    best: { key: "stickrun_best", label: "Récord", suffix: " m" },
    records: [
      { key: "stickrun_best", label: "Récord de distancia", suffix: " m" },
      { key: "stickrun_best_coins", label: "Más monedas" }
    ]
  },
  {
    id: "memoria",
    title: "Juego de Memoria",
    description: "Encontrá los pares. Dos variantes (números e imágenes con sonido) con dificultad y cuatro modos: Clásico, Zen, Niveles y Duelo 2 jugadores.",
    thumb: "assets/thumbs/memoria.png",
    icon: "◈",
    path: "games/memoria/index.html",
    tags: ["Memoria", "Puzzle", "Parejas"],
    category: "Memoria",
    accent: "#ff4d8d",
    best: { key: "memoria_best", label: "Menos movimientos", suffix: " mov" }
  },
  {
    id: "trivia",
    title: "Preguntas y Respuestas",
    description: "Elegí un tema y poné a prueba tu conocimiento respondiendo la trivia.",
    thumb: "assets/thumbs/trivia.png",
    icon: "?",
    path: "games/trivia/index.html",
    tags: ["Trivia", "Quiz", "Cultura"],
    category: "Trivia",
    accent: "#7c4dff",
    best: { key: "trivia_best", label: "Mejor puntaje" }
  },
  {
    id: "snake",
    title: "Snake",
    description: "Comé, crecé y no choques contra tu cola. El clásico con velocidad creciente y récord guardado.",
    thumb: "assets/thumbs/snake.svg",
    icon: "~",
    path: "games/snake/index.html",
    tags: ["Clásico", "Reflejos", "Arcade"],
    category: "Arcade",
    accent: "#16c784",
    best: { key: "snake_best_normal", label: "Récord" },
    records: [
      { key: "snake_best_easy", label: "Récord (Fácil)" },
      { key: "snake_best_normal", label: "Récord (Normal)" },
      { key: "snake_best_hard", label: "Récord (Difícil)" }
    ]
  },
  {
    id: "atrapa",
    title: "Atrapa al Topo",
    description: "Golpeá los topos antes de que se escondan. Esquivá las bombas y cazá los dorados. 30 segundos.",
    thumb: "assets/thumbs/atrapa.svg",
    icon: "o",
    path: "games/atrapa/index.html",
    tags: ["Reflejos", "Arcade", "Rapidito"],
    category: "Arcade",
    accent: "#a855f7",
    best: { key: "atrapa_best", label: "Récord" }
  },
  {
    id: "pong",
    title: "Pong",
    description: "El clásico Pong: 1 jugador contra la CPU o 2 jugadores en el mismo teclado. Primero a 7.",
    thumb: "assets/thumbs/pong.svg",
    icon: "|",
    path: "games/pong/index.html",
    tags: ["Clásico", "Deportes", "2 Jugadores"],
    category: "Deportes",
    accent: "#f472b6",
    best: { key: "pong_wins_normal", label: "Victorias" },
    records: [
      { key: "pong_wins_easy", label: "Victorias (Fácil)" },
      { key: "pong_wins_normal", label: "Victorias (Normal)" },
      { key: "pong_wins_hard", label: "Victorias (Difícil)" }
    ]
  },
  {
    id: "2048",
    title: "2048",
    description: "Deslizá las fichas, uní números iguales y llegá a 2048. Con récord y deshacer.",
    thumb: "assets/thumbs/2048.svg",
    icon: "2",
    path: "games/2048/index.html",
    tags: ["Puzzle", "Números", "Estrategia"],
    category: "Puzzle",
    accent: "#ffb703",
    best: { key: "g2048_best", label: "Récord" }
  },
  {
    id: "tateti",
    title: "Tres en Raya",
    description: "El clásico tateti contra la CPU en tres dificultades. Con marcador de victorias, derrotas y empates.",
    thumb: "assets/thumbs/tateti.svg",
    icon: "X",
    path: "games/tateti/index.html",
    tags: ["Clásico", "Tablero", "CPU"],
    category: "Tablero",
    accent: "#3b82f6",
    best: { key: "tateti_wins_medium", label: "Victorias" },
    records: [
      { key: "tateti_wins_easy", label: "Victorias vs CPU (Fácil)" },
      { key: "tateti_wins_medium", label: "Victorias vs CPU (Medio)" },
      { key: "tateti_wins_hard", label: "Victorias vs CPU (Difícil)" }
    ]
  },
  {
    id: "simon",
    title: "Simón Dice",
    description: "Mirá la secuencia de colores y repetila. Tres dificultades y modo Inverso para exprimir tu memoria. Cada ronda suma un color.",
    thumb: "assets/thumbs/simon.svg",
    icon: "◆",
    path: "games/simon/index.html",
    tags: ["Memoria", "Reflejos", "Colores"],
    category: "Memoria",
    accent: "#22d3ee",
    best: { key: "simon_best_classic_normal", label: "Mejor nivel" },
    records: [
      { key: "simon_best_classic_easy", label: "Mejor nivel — Clásico (Fácil)" },
      { key: "simon_best_classic_normal", label: "Mejor nivel — Clásico (Normal)" },
      { key: "simon_best_classic_hard", label: "Mejor nivel — Clásico (Difícil)" }
    ]
  },
  {
    id: "buscaminas",
    title: "Buscaminas",
    description: "Despejá el tablero sin pisar una mina. Tres dificultades (¡hasta 16×30!), modos Clásico, Sin banderas, Zen y Contrarreloj, y récord por dificultad.",
    thumb: "assets/thumbs/buscaminas.svg",
    icon: "✦",
    path: "games/buscaminas/index.html",
    tags: ["Puzzle", "Lógica", "Clásico"],
    category: "Puzzle",
    accent: "#60a5fa",
    best: { key: "buscaminas_best_clasico_normal", label: "Mejor tiempo", suffix: " s" },
    records: [
      { key: "buscaminas_best_clasico_easy", label: "Mejor tiempo — Clásico (Fácil)", suffix: " s" },
      { key: "buscaminas_best_clasico_normal", label: "Mejor tiempo — Clásico (Normal)", suffix: " s" },
      { key: "buscaminas_best_clasico_hard", label: "Mejor tiempo — Clásico (Difícil)", suffix: " s" }
    ]
  },
  {
    id: "breakout",
    title: "Breakout",
    description: "Rebota la pelota con la paleta y destruí todos los ladrillos. Cada nivel acelera: ¿cuánto aguantás con tres vidas?",
    thumb: "assets/thumbs/breakout.svg",
    icon: "▲",
    path: "games/breakout/index.html",
    tags: ["Arcade", "Habilidad", "Clásico"],
    category: "Arcade",
    accent: "#fb923c",
    best: { key: "breakout_best_normal", label: "Récord" },
    records: [
      { key: "breakout_best_easy", label: "Récord (Fácil)" },
      { key: "breakout_best_normal", label: "Récord (Normal)" },
      { key: "breakout_best_hard", label: "Récord (Difícil)" }
    ]
  },
  {
    id: "conecta4",
    title: "Conecta 4",
    description: "Alineá cuatro fichas en fila, columna o diagonal. Jugá contra la CPU en tres dificultades o contra un amigo en 2 Jugadores.",
    thumb: "assets/thumbs/conecta4.svg",
    icon: "●",
    path: "games/conecta4/index.html",
    tags: ["Tablero", "Estrategia", "Clásico"],
    category: "Tablero",
    accent: "#facc15",
    best: { key: "conecta4_wins_normal", label: "Victorias" },
    records: [
      { key: "conecta4_wins_easy", label: "Victorias vs CPU (Fácil)" },
      { key: "conecta4_wins_normal", label: "Victorias vs CPU (Normal)" },
      { key: "conecta4_wins_hard", label: "Victorias vs CPU (Difícil)" }
    ]
  },
  {
    id: "ahorcado",
    title: "Ahorcado",
    description: "Adiviná la palabra letra por letra antes de completar el dibujo. Tres dificultades, pista de categoría y modos 1 o 2 Jugadores.",
    thumb: "assets/thumbs/ahorcado.svg",
    icon: "Ñ",
    path: "games/ahorcado/index.html",
    tags: ["Palabras", "Letras", "Clásico"],
    category: "Palabras",
    accent: "#b388ff",
    best: { key: "ahorcado_best_normal", label: "Mejor racha" },
    records: [
      { key: "ahorcado_best_easy", label: "Mejor racha (Fácil)" },
      { key: "ahorcado_best_normal", label: "Mejor racha (Normal)" },
      { key: "ahorcado_best_hard", label: "Mejor racha (Difícil)" }
    ]
  },
  {
    id: "blackjack",
    title: "Blackjack / 21",
    description: "Llegá a 21 sin pasarte. Jugá contra el crupier en tres dificultades. Gestioná tus fichas y buscá tu mejor ganancia.",
    thumb: "assets/thumbs/blackjack.svg",
    icon: "♦",
    path: "games/blackjack/index.html",
    tags: ["Cartas", "Blackjack", "Estrategia"],
    category: "Cartas",
    accent: "#4ade80",
    best: { key: "blackjack_best_normal", label: "Mejor ganancia", suffix: "$" },
    records: [
      { key: "blackjack_best_easy", label: "Mejor ganancia (Fácil)", suffix: "$" },
      { key: "blackjack_best_normal", label: "Mejor ganancia (Normal)", suffix: "$" },
      { key: "blackjack_best_hard", label: "Mejor ganancia (Difícil)", suffix: "$" }
    ]
  },
  {
    id: "damas",
    title: "Damas",
    description: "Clásicas damas 8×8 con captura obligatoria. Jugá contra la CPU en tres dificultades o contra un amigo en el mismo dispositivo.",
    thumb: "assets/thumbs/damas.svg",
    icon: "⛀",
    path: "games/damas/index.html",
    tags: ["Tablero", "Estrategia", "Clásico"],
    category: "Tablero",
    accent: "#e8d5a8",
    best: { key: "damas_wins_normal", label: "Victorias vs CPU" },
    records: [
      { key: "damas_wins_easy", label: "Victorias vs CPU (Fácil)" },
      { key: "damas_wins_normal", label: "Victorias vs CPU (Normal)" },
      { key: "damas_wins_hard", label: "Victorias vs CPU (Difícil)" }
    ]
  },
  {
    id: "cocina",
    title: "Cocina",
    description: "Serví los pedidos tocando los ingredientes en el orden de la receta antes de que se venza el tiempo. Combo, niveles y clientes muy apurados.",
    thumb: "assets/thumbs/cocina.svg",
    icon: "♨",
    path: "games/cocina/index.html",
    tags: ["Reflejos", "Tiempo", "Cocina"],
    category: "Reflejos",
    accent: "#ff9f43",
    best: { key: "cocina_best", label: "Récord" },
    records: [
      { key: "cocina_best", label: "Récord — Clásico (Normal)" },
      { key: "cocina_best_timed_normal", label: "Récord — Contrarreloj (Normal)" },
      { key: "cocina_best_levels_normal", label: "Mejor nivel — Niveles (Normal)" },
      { key: "cocina_best_zen_normal", label: "Récord — Zen (Normal)" }
    ]
  },
  {
    id: "penales",
    title: "Penales",
    description: "Tanda de penales: tirador, arquero, completo o 2 jugadores. 5 tiros por lado, muerte súbita si hay empate. Dificultad cambia % atajar del arquero CPU.",
    thumb: "assets/thumbs/penales.svg",
    icon: "⚽",
    path: "games/penales/index.html",
    tags: ["Deportes", "Fútbol", "Reflejos", "2 Jugadores"],
    category: "Deportes",
    accent: "#4ade80",
    best: { key: "penales_wins_normal", label: "Victorias" },
    records: [
      { key: "penales_wins_easy", label: "Victorias (Fácil)" },
      { key: "penales_wins_normal", label: "Victorias (Normal)" },
      { key: "penales_wins_hard", label: "Victorias (Difícil)" }
    ]
  },
  {
    id: "aleteo",
    title: "Aleteo",
    description: "Tocá para aletear y esquivá los tubos. Modo Infinito o Niveles (10). Tres dificultades cambian separación y velocidad. Récord guardado.",
    thumb: "assets/thumbs/aleteo.svg",
    icon: "🐦",
    path: "games/aleteo/index.html",
    tags: ["Arcade", "Reflejos", "Skill", "Infinito", "Niveles"],
    category: "Arcade",
    accent: "#ffd600",
    best: { key: "flappy_best_endless_normal", label: "Récord" },
    records: [
      { key: "flappy_best_endless_easy", label: "Récord — Infinito (Fácil)" },
      { key: "flappy_best_endless_normal", label: "Récord — Infinito (Normal)" },
      { key: "flappy_best_endless_hard", label: "Récord — Infinito (Difícil)" }
    ]
  },
  {
    id: "golf",
    title: "Mini Golf",
    description: "9 hoyos con obstáculos (arena, agua, rough) y modo Práctica. Arrastrá para apuntar y soltá para golpear. Menos golpes = mejor.",
    thumb: "assets/thumbs/golf.svg",
    icon: "⛳",
    path: "games/golf/index.html",
    tags: ["Deportes", "Golf", "Skill", "Física", "9 Hoyos"],
    category: "Deportes",
    accent: "#4ade80",
    best: { key: "golf_best_course", label: "Mejor total" },
    records: [
      { key: "golf_best_course", label: "Mejor total — Campo (9 hoyos)" },
      { key: "golf_best_practice", label: "Mejor total — Práctica" }
    ]
  },

  /* ---------------------- PRÓXIMAMENTE ---------------------- */
  /* Tarjeta única al final del Hub. Cuando agregues un juego real,
     sumalo arriba (sin 'coming') y esta tarjeta sigue como teaser. */
  {
    id: "proximamente",
    title: "Más juegos en camino",
    description: "Estamos cocinando nuevas ideas para el arcade. Volvé pronto para descubrirlas.",
    thumb: null,
    icon: "+",
    path: null,
    tags: ["Próximamente"],
    accent: "#ff8c42",
    coming: true
  }
];
