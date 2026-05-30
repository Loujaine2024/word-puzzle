const app = document.getElementById("app");

const levels = {
  easy: 3,
  medium: 4,
  hard: 6,
};

const images = [
  "images/c1.jpg",
  "images/c2.jpg",
  "images/c6.jpg",
  "images/c8.jpg",
];

let screen = "puzzle";

/* state puzzle */
let showReward = false;
let imageIndex = 0;
let size = 3;
let pieces = [];
let solved = false;
let locked = [];
let showWin = false;
let swapping = null;
let time = 0;
let score = 0;
let isRunning = true;
let moves = 0;
let combo = 0;
let bestCombo = 0;
let transition = false;
let lastScores = {
  3: 0,
  4: 0,
  6: 0
};
let direction = "right";
let animating = false;

let bestScores = (() => {
  const saved = localStorage.getItem("bestScores");
  return saved ? JSON.parse(saved) : { 3: 0, 4: 0, 6: 0 };
})();

const successAudio = new Audio("Sounds/success.mp3");

let timerInterval = null;
let comboTimeout = null;

/* =========================
   HELPERS
========================= */
function shuffleArray(arr) {
  return [...arr]
    .map(v => ({ ...v }))
    .sort(() => Math.random() - 0.5);
}

function saveBestScores() {
  localStorage.setItem("bestScores", JSON.stringify(bestScores));
}

function currentImage() {
  return images[imageIndex];
}

function calculateScoreGain(comboValue) {
  const basePoints = 50;
  const comboBonus = comboValue * 20;
  return basePoints + comboBonus;
}

function getStars() {
  if (score > 800) return 3;
  if (score > 500) return 2;
  return 1;
}

function startTimer() {
  stopTimer();

  if (!isRunning) return;

  timerInterval = setInterval(() => {
    time += 1;
    const timeEl = document.querySelector(".js-time");
    if (timeEl) timeEl.textContent = `${time}s`;
  }, 1000);
}

function stopTimer() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

function generatePuzzle(gridSize) {
  const initial = [];
  let id = 0;

  for (let row = 0; row < gridSize; row++) {
    for (let col = 0; col < gridSize; col++) {
      initial.push({
        id,
        correctIndex: id,
        row,
        col,
      });
      id++;
    }
  }

  pieces = shuffleArray(initial);
  solved = false;
  locked = Array(initial.length).fill(false);
}

function initPuzzleGame() {
  showReward = false;
  imageIndex = 0;
  size = 3;
  pieces = [];
  solved = false;
  locked = [];
  showWin = false;
  swapping = null;
  time = 0;
  score = 0;
  isRunning = true;
  moves = 0;
  combo = 0;
  bestCombo = 0;
  transition = false;
  direction = "right";
  animating = false;
  lastScores = { 3: 0, 4: 0, 6: 0 };

  generatePuzzle(size);
}

function resetGame(newSize) {
  transition = true;
  isRunning = false;
  stopTimer();
  render();

  setTimeout(() => {
    solved = false;
    locked = [];
    showWin = false;
    showReward = false;
    swapping = null;

    time = 0;
    score = 0;
    moves = 0;
    combo = 0;
    bestCombo = 0;

    pieces = [];
    size = Number(newSize);

    generatePuzzle(size);

    isRunning = true;
    transition = false;

    render();
    startTimer();
  }, 300);
}

function changeImage(newIndex) {
  animating = true;
  direction = newIndex > imageIndex ? "right" : "left";
  render();

  setTimeout(() => {
    imageIndex = newIndex;
    generatePuzzle(size);
    animating = false;
    render();
  }, 450);
}

function handleDragStart(e, id) {
  e.dataTransfer.setData("pieceId", id);
}

function handleDrop(e, index) {
  e.preventDefault();

  const draggedId = Number(e.dataTransfer.getData("pieceId"));
  const draggedIndex = pieces.findIndex(p => p.id === draggedId);

  if (Number.isNaN(draggedId) || draggedIndex === -1) return;
  if (draggedIndex === index) return;
  if (locked[index]) return;

  navigator.vibrate?.(30);

  const newMoves = moves + 1;
  const newCombo = combo + 1;
  const currentTime = time;

  moves = newMoves;
  combo = newCombo;
  bestCombo = Math.max(bestCombo, newCombo);

  swapping = { from: draggedIndex, to: index };

  const newPieces = [...pieces];
  [newPieces[index], newPieces[draggedIndex]] =
    [newPieces[draggedIndex], newPieces[index]];

  pieces = newPieces;

  clearTimeout(comboTimeout);
  comboTimeout = setTimeout(() => {
    combo = 0;
    const comboEl = document.querySelector(".js-combo");
    if (comboEl) comboEl.textContent = combo;
  }, 2000);

  setTimeout(() => {
    swapping = null;
    render();
  }, 300);

  const gain = calculateScoreGain(newCombo);
  const timePenalty = Math.floor(time / 5);
  score = Math.max(0, score + gain - timePenalty);

  render();
  checkWin(newPieces, newMoves, newCombo, currentTime);
}

function checkWin(currentPieces, currentMoves, currentCombo, currentTime) {
  const win = currentPieces.every((p, i) => p.correctIndex === i);

  if (win && !solved) {
    navigator.vibrate?.([100, 50, 100]);

    locked = currentPieces.map((p, i) => p.correctIndex === i);
    solved = true;
    showWin = true;

    successAudio.currentTime = 0;
    successAudio.play().catch(() => {});

    const finalScore = score;

    bestScores = {
      ...bestScores,
      [size]: Math.max(Number(bestScores[size]) || 0, finalScore)
    };
    saveBestScores();

    lastScores = {
      ...lastScores,
      [size]: finalScore
    };

    isRunning = false;
    stopTimer();

    if (typeof confetti === "function") {
      confetti({
        particleCount: 200,
        spread: 100,
        origin: { y: 0.6 },
      });
    }

    render();
  }
}

/* =========================
   RENDER HOME (non utilisé)
========================= */
function renderHome() {
  app.innerHTML = `
    <div class="home">
      <div class="logo">
        <img src="images/logo.png" alt="logo" />
      </div>

      <div class="top-bar">
        <img src="images/home-title.png" alt="title" class="title-logo" />
        <img src="images/ice.png" alt="ice" class="ice-img" />
      </div>

      <p class="subtitle">Assemble le puzzle et gagne ta récompense</p>

      <button class="btn play" id="startPuzzleBtn">PLAY</button>
    </div>
  `;

  const startBtn = document.getElementById("startPuzzleBtn");
  if (startBtn) {
    startBtn.addEventListener("click", () => {
      screen = "puzzle";
      initPuzzleGame();
      render();
      startTimer();
    });
  }
}

/* =========================
   RENDER PUZZLE
========================= */
function renderPuzzle() {
  const piecesHTML = pieces.map((piece, index) => {
    const isLocked = locked[index];
    const isSwapping =
      swapping && (swapping.from === index || swapping.to === index);

    return `
      <div
        class="piece ${isLocked ? "locked" : ""} ${isSwapping ? "swapping" : ""}"
        draggable="${!isLocked}"
        data-piece-id="${piece.id}"
        data-index="${index}"
        style="
          background-image: url('${currentImage()}');
          background-size: ${size * 100}% ${size * 100}%;
          background-position: ${(piece.col * 100) / (size - 1)}% ${(piece.row * 100) / (size - 1)}%;
        "
      ></div>
    `;
  }).join("");

  const solvedHTML = solved
    ? `<h3 class="win">🎉 Bravo !</h3>`
    : "";

  const winHTML = showWin
    ? `
      <div class="overlayWin">
        <h1>🎉 You Win!</h1>

        <div class="stars">${"⭐".repeat(getStars())}</div>

        <div class="summary">
          <p>⏱️ Temps : ${time}s</p>
          <p>🎯 Moves : ${moves}</p>
          <p>🔥 Best Combo : ${bestCombo}</p>
          <p>🏆 Score : ${score}</p>
        </div>

        <div class="overlayActions">
          <button id="nextLevelBtn">➡️ Niveau suivant</button>
          <button id="rewardBtn">🎁 Récompense</button>
          <button id="replayBtn">🔄 Rejouer</button>
        </div>
      </div>
    `
    : "";

  const rewardHTML = showReward
    ? `
      <div class="overlayWin">
        <h1>🎁 Récompense obtenue</h1>

        <div class="rewardCard">
          <h2>🔥 Code exclusif Flash Sale</h2>
          <div class="rewardCode">SELJAFLASH</div>

          <p>⚡ Accès à une offre exclusive limitée dans le temps</p>
          <p>💸 Jusqu’à -15% sur une sélection d’articles</p>
          <p>⏳ Valable uniquement 24h</p>
          <p>🚨 Offre réservée aux gagnants du jeu</p>
          <p>🌐 site : selja.tn</p>
        </div>

        <div class="overlayActions">
          <button id="backToGameBtn">🔙 Retour au jeu</button>
        </div>
      </div>
    `
    : "";

  app.innerHTML = `
    <div class="container">
      <div class="titleWrapper">
        <img src="images/p3.png" alt="Puzzle Glace Selja" />
      </div>

      <div class="topBarPuzzle">
        <div class="levels">
          <button id="easyBtn">Facile</button>
          <button id="mediumBtn">Moyen</button>
          <button id="hardBtn">Difficile</button>
        </div>

        <div class="bestScore">
          🏆 Best Score : <span class="js-best-score">${bestScores[size] || 0}</span>
        </div>
      </div>

      <div class="stats">
        <p>⏱️ Temps : <span class="js-time">${time}s</span></p>
        <p>🎯 Moves : <span class="js-moves">${moves}</span></p>
        <p>🔥 Combo : <span class="js-combo">${combo}</span></p>
        <p>🏆 Score : <span class="js-score">${score}</span></p>
        <button class="restartBtn" id="restartBtn">Restart</button>
      </div>

      ${solvedHTML}

      <div class="gameWrapper">
        <button class="arrowLeft" id="prevImageBtn">◀</button>

        <div class="preview ${animating ? `flip ${direction}` : ""}">
          <img src="${currentImage()}" alt="preview" />
        </div>

        <div
          class="grid ${transition ? "fadeZoom" : ""} ${animating ? `flip ${direction}` : ""}"
          style="grid-template-columns: repeat(${size}, 1fr); grid-auto-rows: 1fr;"
          id="puzzleGrid"
        >
          ${piecesHTML}
        </div>

        <button class="arrowRight" id="nextImageBtn">▶</button>
      </div>

      <div class="logo">
        <img src="images/logo.png" alt="logo" />
      </div>

      ${winHTML}
      ${rewardHTML}
    </div>
  `;

  bindPuzzleEvents();
}

function bindPuzzleEvents() {
  const easyBtn = document.getElementById("easyBtn");
  const mediumBtn = document.getElementById("mediumBtn");
  const hardBtn = document.getElementById("hardBtn");
  const restartBtn = document.getElementById("restartBtn");
  const prevImageBtn = document.getElementById("prevImageBtn");
  const nextImageBtn = document.getElementById("nextImageBtn");

  if (easyBtn) easyBtn.addEventListener("click", () => resetGame(levels.easy));
  if (mediumBtn) mediumBtn.addEventListener("click", () => resetGame(levels.medium));
  if (hardBtn) hardBtn.addEventListener("click", () => resetGame(levels.hard));
  if (restartBtn) restartBtn.addEventListener("click", () => resetGame(size));

  if (prevImageBtn) {
    prevImageBtn.addEventListener("click", () => {
      const newIndex = imageIndex === 0 ? images.length - 1 : imageIndex - 1;
      direction = "left";
      changeImage(newIndex);
    });
  }

  if (nextImageBtn) {
    nextImageBtn.addEventListener("click", () => {
      const newIndex = (imageIndex + 1) % images.length;
      direction = "right";
      changeImage(newIndex);
    });
  }

  document.querySelectorAll(".piece").forEach(pieceEl => {
    const pieceId = Number(pieceEl.dataset.pieceId);
    const index = Number(pieceEl.dataset.index);

    pieceEl.addEventListener("dragstart", (e) => handleDragStart(e, pieceId));
    pieceEl.addEventListener("dragover", (e) => e.preventDefault());
    pieceEl.addEventListener("drop", (e) => handleDrop(e, index));
  });

  const nextLevelBtn = document.getElementById("nextLevelBtn");
  const rewardBtn = document.getElementById("rewardBtn");
  const replayBtn = document.getElementById("replayBtn");
  const backToGameBtn = document.getElementById("backToGameBtn");

  if (nextLevelBtn) {
    nextLevelBtn.addEventListener("click", () => {
      if (size === 3) resetGame(4);
      else if (size === 4) resetGame(6);
    });
  }

  if (rewardBtn) {
    rewardBtn.addEventListener("click", () => {
      showWin = false;
      showReward = true;
      render();
    });
  }

  if (replayBtn) {
    replayBtn.addEventListener("click", () => {
      resetGame(size);
    });
  }

  if (backToGameBtn) {
    backToGameBtn.addEventListener("click", () => {
      showReward = false;
      resetGame(size);
    });
  }
}

/* =========================
   GLOBAL RENDER
========================= */
function render() {
  if (screen === "home") {
    renderHome();
  } else if (screen === "puzzle") {
    renderPuzzle();
  }
}

// Lancement direct du jeu
initPuzzleGame();
render();
startTimer();