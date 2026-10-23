// Las preguntas y respuestas ahora se cargan como script clásico (questions-and-answers.js)
// antes que este archivo, por lo que "questionsAndAnswers" ya está disponible como variable global.

var A = window.Arcade || {};
var S = A.sound || { blip: function () {}, coin: function () {}, hit: function () {}, win: function () {}, over: function () {}, ensure: function () {}, unlock: function () {} };
var storage = A.storage || { getNum: function (k, d) { return Number(localStorage.getItem(k) || d); }, set: function (k, v) { localStorage.setItem(k, v); } };

//Variables
let selectedQuestions = [];
let score = 0;
let best = 0;
let paused = false;
let currentQuestionIndex = 0;
let currentTimeoutId = null;
let currentQuestionData = null;

// DOM elements (initialized in init)
let btnPause, btnMute, overlayPause, btnResume, btnPauseNew;
let questionContainer, optionContainer, resultContainer;

// Pause functions
function pause() {
  if (paused) return;
  paused = true;
  if (currentTimeoutId) {
    clearTimeout(currentTimeoutId);
    currentTimeoutId = null;
  }
  btnPause.textContent = "▶ Seguir";
  overlayPause.classList.remove("tr-overlay--hidden");
}

function resume() {
  if (!paused) return;
  paused = false;
  btnPause.textContent = "⏸ Pausa";
  overlayPause.classList.add("tr-overlay--hidden");
  // If we were in the middle of a question, resume the timeout
  if (currentQuestionData && currentQuestionIndex < selectedQuestions.length) {
    currentTimeoutId = setTimeout(() => {
      showQuestion(currentQuestionIndex + 1);
    }, 1000);
  }
}

function init() {
  // Check if questionsAndAnswers is available
  if (typeof questionsAndAnswers === "undefined") {
    console.warn("questionsAndAnswers not loaded, trivia cannot start");
    if (questionContainer) {
      questionContainer.innerHTML = '<h2 class="question">Error: Preguntas no cargadas</h2>';
    }
    return;
  }

  // Cache DOM elements
  btnPause = document.getElementById('btn-pause');
  btnMute = document.getElementById('btn-mute');
  overlayPause = document.getElementById('overlay-pause');
  btnResume = document.getElementById('btn-resume');
  btnPauseNew = document.getElementById('btn-pause-new');
  questionContainer = document.querySelector('#question-container');
  optionContainer = document.querySelector('#option-container');
  resultContainer = document.querySelector('#result-container');

  best = storage.getNum("trivia_best", 0);

  // Wire up pause buttons
  if (btnPause) btnPause.addEventListener("click", () => { if (paused) resume(); else pause(); });
  if (btnResume) btnResume.addEventListener("click", resume);
  if (btnPauseNew) btnPauseNew.addEventListener("click", () => { paused = false; score = 0; showTopics(); });
  if (btnMute) btnMute.addEventListener("click", () => {
    if (typeof S.toggle === "function") S.toggle();
    const muted = typeof S.isMuted === "function" ? S.isMuted() : false;
    btnMute.textContent = "Sonido: " + (muted ? "OFF" : "ON");
    btnMute.setAttribute("aria-pressed", muted ? "true" : "false");
  });

  // Start the game
  showTopics();
}

function showTopics(){
    resultContainer.innerHTML = ''; // Limpia el contenedor de resultados para que no muestre el resultado anterior al mostrar los temas nuevamente.
    optionContainer.innerHTML = ''; // Limpia las opciones de la partida anterior.

    // Mantiene los estilos de los contenedores y muestra en pantalla
    questionContainer.innerHTML = '<p class="tr-kicker">Trivia</p><h2 class="question">Elegí un tema</h2>';

    // El forEach recorre cada categoría de preguntas y respuestas, (option) es un objeto que representa cada categoría.
    Object.keys(questionsAndAnswers).forEach((option)=>{
        optionContainer.innerHTML += `<p class="option">${option.charAt(0).toUpperCase() + option.slice(1)}</p>`; //Primer letra en mayúscula y todo lo demás en minúscula.
        // Las comillas invertidas se hacen apretando Alt + cerrar corchete.
        // El ${} permite insertar el valor de la variable (option) dentro de la cadena de texto. Insertar código JS en un texto HTML.
    })

    const options = optionContainer.querySelectorAll('.option'); // Selecciona todas las opciones de categoría que se han creado dinámicamente y las almacena en la variable options.
    //Es una lista de nodos, no un array.

    // El forEach recorre cada opción de categoría y le agrega un evento de clic. Cuando se hace clic en una opción, se ejecuta la función que imprime la opción seleccionada en la consola. Por lo tanto al apretar en una opción, en consola se muestra la opción seleccionada.
    options.forEach((option)=>{
        option.addEventListener('click', ()=>{
            const topic = option.innerHTML.toLowerCase(); // Convierte el texto de la opción a minúsculas para facilitar la comparación con las claves del objeto questionsAndAnswers.
            selectTopic(topic);
        })
    })
}

//Función para seleccionar un tema y muestra la primer pregunta de dicho tema seleccionado.
function selectTopic(topic){
    S.ensure(); S.unlock(); S.blip();
    selectedQuestions = questionsAndAnswers[topic];
    showQuestion(0);
    
}

function showQuestion(index){

    if(index >= selectedQuestions.length){
        showResult();
        return;
    }

    currentQuestionIndex = index;
    currentQuestionData = selectedQuestions[index];
    const {pregunta, respuestas, respuestaCorrecta} = currentQuestionData;
    questionContainer.innerHTML = `<h2 class="question">${pregunta}</h2>`;

    showOptions(respuestas, respuestaCorrecta, index);
}


function showOptions(respuestas, respuestaCorrecta, index){

    optionContainer.innerHTML = ''; // Limpia las opciones anteriores antes de mostrar las nuevas opciones para la pregunta actual.
    respuestas.forEach((answer)=>{
        optionContainer.innerHTML += `<p class="option">${answer}</p>`
    })

    const options = optionContainer.querySelectorAll('.option'); // Selecciona todas las opciones de respuesta que se han creado dinámicamente y las almacena en la variable options.
    
    options.forEach((option)=>{
        option.addEventListener('click', ()=>{
            if (paused) return;
            // Comparar lo que el usuario hizo click con la respuesta correcta.
            if(option.innerHTML === respuestaCorrecta){
                option.classList.add('correct');
                score++;
                S.coin();
            }else{
                option.classList.add('incorrect');
                S.hit();
            }
            // correct e incorrect son clases CSS para definir estilos si es correcta o incorrecta la respuesta seleccionada.

            // Clear any existing timeout
            if (currentTimeoutId) {
                clearTimeout(currentTimeoutId);
            }
            
            currentTimeoutId = setTimeout(()=>{
                if (!paused) {
                    showQuestion(index + 1);
                }
            }, 
            1000) //1 segundo de espera.

        })
    })
}

function showResult(){
    questionContainer.innerHTML = '';
    optionContainer.innerHTML = '';

    var isRecord = score > best;
    if (isRecord) { best = score; storage.set("trivia_best", best); }
    if (score === selectedQuestions.length) S.win(); else S.over();

    resultContainer.innerHTML = `<h2 class="total">Puntaje final: ${score} de ${selectedQuestions.length} preguntas acertadas</h2>
    <p class="tr-record">Récord: ${best}${isRecord ? " · ¡Nuevo récord!" : ""}</p>
    <div class="button-container">
    <button id="restartBtn"> Reiniciar</button>
    </div>
    `;


const restartButton = resultContainer.querySelector('#restartBtn');

restartButton.addEventListener('click', ()=>{
    score = 0; // Reinicia el puntaje a 0 para que al reiniciar el juego no se mantenga el puntaje anterior.
    showTopics();
})
}

// Initialize when DOM is ready
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}