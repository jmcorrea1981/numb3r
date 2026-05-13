"use strict";

/* =========================
   TRADUCCIONES
========================= */

const traducciones = {
    es: {
        titulo:          "Adivina el Número",
        subtitulo:       "Supervivencia lógica",
        dificultad:      "Dificultad:",
        facil:           "Fácil (1–50)",
        medio:           "Medio (1–100)",
        dificil:         "Difícil (1–500)",
        comenzar:        "Comenzar",
        juego:           "Juego",
        placeholder:     "Ingresa un número",
        intentar:        "Probar",
        victoria:        "¡Victoria!",
        jugarOtraVez:    "Jugar otra vez",
        menu:            "Menú",
        derrota:         "Derrota",
        intentarDeNuevo: "Intentar de nuevo",
        invalido:        (max) => `Número inválido. Ingresa un valor entre 1 y ${max}.`,
        masAlto:         "⬆️ Más alto",
        masBajo:         "⬇️ Más bajo",
        resumenVictoria: (n, intentos, t) =>
            `✅ ¡Correcto! El número era <strong>${n}</strong><br>
             Intentos: <strong>${intentos}</strong><br>
             Tiempo usado: <strong>${t}s</strong>`,
        resumenDerrota: (n, intentos) =>
            `⏱️ ¡Se acabó el tiempo!<br>
             El número era <strong>${n}</strong><br>
             Intentos: <strong>${intentos}</strong>`,
    },
    en: {
        titulo:          "Guess the Number",
        subtitulo:       "Logical Survival",
        dificultad:      "Difficulty:",
        facil:           "Easy (1–50)",
        medio:           "Medium (1–100)",
        dificil:         "Hard (1–500)",
        comenzar:        "Start Game",
        juego:           "Game",
        placeholder:     "Enter a number",
        intentar:        "Try",
        victoria:        "Victory!",
        jugarOtraVez:    "Play Again",
        menu:            "Menu",
        derrota:         "Defeat",
        intentarDeNuevo: "Try Again",
        invalido:        (max) => `Invalid number. Enter a value between 1 and ${max}.`,
        masAlto:         "⬆️ Go higher",
        masBajo:         "⬇️ Go lower",
        resumenVictoria: (n, intentos, t) =>
            `✅ Correct! The number was <strong>${n}</strong><br>
             Attempts: <strong>${intentos}</strong><br>
             Time used: <strong>${t}s</strong>`,
        resumenDerrota: (n, intentos) =>
            `⏱️ Time's up!<br>
             The number was <strong>${n}</strong><br>
             Attempts: <strong>${intentos}</strong>`,
    }
};

let idioma = "es";

function t(clave, ...args) {
    const val = traducciones[idioma][clave];
    return typeof val === "function" ? val(...args) : val;
}

function aplicarIdioma() {
    document.querySelectorAll("[data-i18n]").forEach(el => {
        el.textContent = t(el.dataset.i18n);
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach(el => {
        el.placeholder = t(el.dataset.i18nPlaceholder);
    });
    document.getElementById("btnIdioma").textContent = idioma === "es" ? "🇪🇸" : "🇺🇸";
}

/* =========================
   ESTADO GLOBAL SEGURO
========================= */

const GAME_STATE = {
    IDLE:    "idle",
    PLAYING: "playing",
    WON:     "won",
    LOST:    "lost"
};

let gameState     = GAME_STATE.IDLE;
let numeroSecreto = 0;
let intentos      = 0;
let tiempo        = 0;
let tiempoInicial = 0;
let intervalo     = null;
let numeroMaximo  = 100;
let bloqueado     = false;

/* =========================
   DOM
========================= */

const inputNumero = document.getElementById("inputNumero");
const mensaje     = document.getElementById("mensaje");
const historial   = document.getElementById("historial");
const timerNumero = document.getElementById("timerNumero");
const btnIntentar = document.getElementById("btnIntentar");
const btnComenzar = document.getElementById("btnComenzar");

/* =========================
   SFX
========================= */

const sfxClick = document.getElementById("sfxClick");
const sfxWin   = document.getElementById("sfxWin");
const sfxLose  = document.getElementById("sfxLose");

function playSound(audio) {
    if (!audio) return;
    audio.currentTime = 0;
    audio.play().catch(() => {});
}

/* =========================
   DARK MODE
========================= */

document.getElementById("btnModoOscuro").addEventListener("click", () => {
    document.body.classList.toggle("dark-mode");
});

/* =========================
   IDIOMA
========================= */

document.getElementById("btnIdioma").addEventListener("click", () => {
    idioma = idioma === "es" ? "en" : "es";
    aplicarIdioma();
});

/* =========================
   HELPERS
========================= */

function setState(state) { gameState = state; }
function isPlaying()     { return gameState === GAME_STATE.PLAYING; }

function safeParseNumber(value) {
    const n = Number(String(value).trim());
    return Number.isFinite(n) ? n : null;
}

/* =========================
   TIMER
========================= */

function iniciarTimer() {
    detenerTimer();

    intervalo = setInterval(() => {
        if (!isPlaying()) { detenerTimer(); return; }

        tiempo--;
        timerNumero.textContent = tiempo;

        if (tiempo <= 10) {
            timerNumero.style.color     = "#e53935";
            timerNumero.style.transform = "scale(1.3)";
            setTimeout(() => { timerNumero.style.transform = "scale(1)"; }, 150);
        } else {
            timerNumero.style.color     = "";
            timerNumero.style.transform = "";
        }

        if (tiempo <= 0) perder();
    }, 1000);
}

function detenerTimer() {
    if (intervalo) { clearInterval(intervalo); intervalo = null; }
}

/* =========================
   RESET TOTAL
========================= */

function resetTotal() {
    detenerTimer();

    numeroSecreto = 0;
    intentos      = 0;
    tiempo        = 0;
    tiempoInicial = 0;
    numeroMaximo  = 100;
    bloqueado     = false;

    setState(GAME_STATE.IDLE);

    mensaje.textContent      = "";
    historial.innerHTML      = "";
    inputNumero.value        = "";
    inputNumero.disabled     = false;
    btnIntentar.disabled     = false;

    timerNumero.textContent      = "0";
    timerNumero.style.color      = "";
    timerNumero.style.transform  = "";
}

/* =========================
   BLOQUEO
========================= */

function bloquearJuego() {
    bloqueado            = true;
    inputNumero.disabled = true;
    btnIntentar.disabled = true;
    detenerTimer();
}

/* =========================
   NAVEGACIÓN
========================= */

function mostrarPantalla(nombre) {
    document.querySelectorAll(".pantalla").forEach(p => p.classList.remove("activa"));
    const target = document.getElementById("pantalla" + nombre);
    if (!target) return;
    void target.offsetWidth;
    target.classList.add("activa");
    if (nombre !== "Juego") detenerTimer();
}

/* =========================
   INICIO
========================= */

btnComenzar.addEventListener("click", () => {
    iniciarJuego();
    mostrarPantalla("Juego");
});

function iniciarJuego() {
    resetTotal();

    numeroMaximo  = Number(document.getElementById("dificultad").value);
    numeroSecreto = Math.floor(Math.random() * numeroMaximo) + 1;
    intentos      = 0;
    bloqueado     = false;

    setState(GAME_STATE.PLAYING);

    const tiempos = { 50: 30, 100: 60, 500: 120 };
    tiempoInicial = tiempos[numeroMaximo] || 60;
    tiempo        = tiempoInicial;

    timerNumero.textContent = tiempoInicial;

    iniciarTimer();
}

/* =========================
   JUEGO PRINCIPAL
========================= */

btnIntentar.addEventListener("click", procesar);

inputNumero.addEventListener("keydown", (e) => {
    if (e.key === "Enter") procesar();
});

function procesar() {
    if (!isPlaying() || bloqueado) return;

    const n = safeParseNumber(inputNumero.value);

    if (n === null || n < 1 || n > numeroMaximo) {
        mensaje.textContent = t("invalido", numeroMaximo);
        inputNumero.classList.remove("shake");
        void inputNumero.offsetWidth;
        inputNumero.classList.add("shake");
        inputNumero.addEventListener("animationend", () => {
            inputNumero.classList.remove("shake");
        }, { once: true });
        return;
    }

    playSound(sfxClick);
    intentos++;

    if (n === numeroSecreto) { ganar(); return; }

    const pista = n < numeroSecreto ? t("masAlto") : t("masBajo");
    mensaje.textContent = pista;

    const li = document.createElement("li");
    li.textContent = `${n} — ${pista}`;
    li.className   = n < numeroSecreto ? "mayor" : "menor";
    historial.appendChild(li);

    inputNumero.value = "";
    inputNumero.focus();
}

/* =========================
   WIN / LOSE
========================= */

function ganar() {
    if (gameState !== GAME_STATE.PLAYING) return;

    setState(GAME_STATE.WON);
    bloquearJuego();
    playSound(sfxWin);

    const tiempoUsado = tiempoInicial - tiempo;
    document.getElementById("resumen").innerHTML =
        t("resumenVictoria", numeroSecreto, intentos, tiempoUsado);

    confetti({ particleCount: 180, spread: 80 });
    mostrarPantalla("Victoria");
}

function perder() {
    if (gameState !== GAME_STATE.PLAYING) return;

    setState(GAME_STATE.LOST);
    bloquearJuego();
    playSound(sfxLose);

    document.getElementById("resumenDerrota").innerHTML =
        t("resumenDerrota", numeroSecreto, intentos);

    mostrarPantalla("Derrota");
}

/* =========================
   REINICIO / MENÚ
========================= */

document.getElementById("btnReiniciar1")?.addEventListener("click", () => {
    iniciarJuego(); mostrarPantalla("Juego");
});
document.getElementById("btnReiniciar2")?.addEventListener("click", () => {
    iniciarJuego(); mostrarPantalla("Juego");
});
document.getElementById("btnMenu1")?.addEventListener("click", () => {
    resetTotal(); mostrarPantalla("Menu");
});
document.getElementById("btnMenu2")?.addEventListener("click", () => {
    resetTotal(); mostrarPantalla("Menu");
});

/* =========================
   INIT
========================= */

aplicarIdioma();
resetTotal();