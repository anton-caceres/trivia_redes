let questions = [];
let currentIndex = 0;
let answers = [];
let playerName = "";

const setupSection = document.getElementById("setup-section");
const gameSection = document.getElementById("game-section");
const resultSection = document.getElementById("result-section");
const statusSpan = document.getElementById("network-status");

const playerInput = document.getElementById("player-name");
const questionCountSelect = document.getElementById("question-count");
const startBtn = document.getElementById("start-btn");

const labelPlayer = document.getElementById("label-player");
const currentQuestionIndexSpan = document.getElementById(
  "current-question-index"
);
const totalQuestionsSpan = document.getElementById("total-questions");
const questionCategorySpan = document.getElementById("question-category");
const questionDifficultySpan =
  document.getElementById("question-difficulty");
const questionText = document.getElementById("question-text");
const optionsContainer = document.getElementById("options-container");
const nextBtn = document.getElementById("next-btn");

const resultPlayerName = document.getElementById("result-player-name");
const resultScore = document.getElementById("result-score");
const resultExtra = document.getElementById("result-extra");
const networkDetail = document.getElementById("network-detail");
const playAgainBtn = document.getElementById("play-again-btn");

// Monitoreo básico de red
function checkNetworkStatus() {
  fetch("/api/questions?amount=1", { method: "GET" })
    .then((r) => {
      if (!r.ok) throw new Error("Error");
      statusSpan.textContent = "🟢 Conectado al servidor";
      statusSpan.classList.remove("status-error");
      statusSpan.classList.add("status-ok");
    })
    .catch(() => {
      statusSpan.textContent = "🔴 Servidor no disponible";
      statusSpan.classList.remove("status-ok");
      statusSpan.classList.add("status-error");
    });
}
setInterval(checkNetworkStatus, 5000);
window.onload = checkNetworkStatus;

startBtn.onclick = () => {
  playerName = playerInput.value.trim() || "Anónimo";
  const amount = parseInt(questionCountSelect.value, 10);

  startBtn.disabled = true;
  startBtn.textContent = "Cargando preguntas...";

  fetch(`/api/questions?amount=${amount}`)
    .then((r) => r.json())
    .then((data) => {
      questions = data.questions;
      currentIndex = 0;
      answers = [];
      totalQuestionsSpan.textContent = questions.length;
      labelPlayer.textContent = `Jugador/a: ${playerName}`;
      setupSection.classList.add("hidden");
      resultSection.classList.add("hidden");
      gameSection.classList.remove("hidden");
      renderQuestion();
    })
    .catch((err) => {
      console.error("Error al obtener preguntas", err);
      alert("No se pudieron cargar las preguntas. Ver consola.");
    })
    .finally(() => {
      startBtn.disabled = false;
      startBtn.textContent = "Comenzar partida";
    });
};

function renderQuestion() {
  const q = questions[currentIndex];
  currentQuestionIndexSpan.textContent = currentIndex + 1;
  questionCategorySpan.textContent = q.category;
  questionDifficultySpan.textContent = `Dificultad: ${q.difficulty}`;
  questionText.textContent = q.question;

  optionsContainer.innerHTML = "";
  nextBtn.classList.add("hidden");

  q.options.forEach((opt, idx) => {
    const btn = document.createElement("button");
    btn.className = "option-btn";
    btn.textContent = opt;
    btn.onclick = () => selectOption(idx, btn);
    optionsContainer.appendChild(btn);
  });
}

function selectOption(idx, btnElement) {
  // Marcar selección visual
  const all = optionsContainer.querySelectorAll(".option-btn");
  all.forEach((b) => b.classList.remove("option-selected"));
  btnElement.classList.add("option-selected");

  // Guardar respuesta (si existe reemplaza)
  const qid = questions[currentIndex].id;
  const existingIndex = answers.findIndex((a) => a.questionId === qid);
  if (existingIndex >= 0) {
    answers[existingIndex].selectedIndex = idx;
  } else {
    answers.push({ questionId: qid, selectedIndex: idx });
  }

  nextBtn.classList.remove("hidden");
}

nextBtn.onclick = () => {
  if (currentIndex < questions.length - 1) {
    currentIndex++;
    renderQuestion();
  } else {
    finishGame();
  }
};

function finishGame() {
  gameSection.classList.add("hidden");
  resultSection.classList.remove("hidden");

  fetch("/api/submit", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      playerName,
      answers,
    }),
  })
    .then((r) => r.json())
    .then((data) => {
      resultPlayerName.textContent = data.playerName;
      resultScore.textContent = `${data.score} / ${data.total}`;
      let msg = "";
      const ratio = data.total > 0 ? data.score / data.total : 0;
      if (ratio === 1) msg = "¡Perfecto! 🎉";
      else if (ratio >= 0.7) msg = "¡Muy bien! 🙌";
      else if (ratio >= 0.4) msg = "Bien, pero se puede mejorar 😉";
      else msg = "Toca estudiar un poquito más 😅";
      resultExtra.textContent = msg;

      networkDetail.textContent = `La partida se registró desde la IP ${data.clientIp} usando: ${data.userAgent}. Esto demuestra el lado de redes del proyecto (cliente–servidor, HTTP, registro por IP).`;
    })
    .catch((err) => {
      console.error("Error al enviar resultados", err);
      resultExtra.textContent =
        "Hubo un problema al registrar el resultado en el servidor.";
    });
}

playAgainBtn.onclick = () => {
  setupSection.classList.remove("hidden");
  resultSection.classList.add("hidden");
  gameSection.classList.add("hidden");
};
