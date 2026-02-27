// Demo 5: Odd One Out Game
import { embedBatch } from '../model.js';
import { pairwiseCosineSimilarity } from '../utils.js';

let rounds = [];
let currentRound = 0;
let score = 0;
let totalPlayed = 0;

async function loadRounds() {
  const res = await fetch('data/examples.json');
  const data = await res.json();
  rounds = shuffle(data.oddOneOut);
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Find the outlier using average pairwise similarity
// The outlier is the sentence with the lowest average similarity to the others
function findModelOutlier(matrix) {
  const n = matrix.length;
  let minAvg = Infinity, minIdx = 0;
  for (let i = 0; i < n; i++) {
    let sum = 0;
    for (let j = 0; j < n; j++) {
      if (i !== j) sum += matrix[i][j];
    }
    const avg = sum / (n - 1);
    if (avg < minAvg) {
      minAvg = avg;
      minIdx = i;
    }
  }
  return minIdx;
}

function updateScore() {
  document.getElementById('game-score').textContent = `Score: ${score} / ${totalPlayed}`;
}

async function showRound() {
  const gameArea = document.getElementById('game-area');
  const feedback = document.getElementById('game-feedback');
  feedback.innerHTML = '';

  if (currentRound >= rounds.length) {
    gameArea.innerHTML = `<div style="grid-column:1/-1; text-align:center; padding:2rem;">
      <h3>Game Over!</h3>
      <p>Final score: ${score} / ${totalPlayed}</p>
      <p style="color:var(--text-muted); margin-top:0.5rem">${score === totalPlayed ? 'Perfect!' : score >= totalPlayed * 0.7 ? 'Great job!' : 'Keep practicing!'}</p>
    </div>`;
    return;
  }

  const round = rounds[currentRound];
  // Shuffle the sentence display order, tracking original indices
  const indices = [0, 1, 2, 3];
  const shuffled = shuffle(indices);

  gameArea.innerHTML = shuffled.map((origIdx, displayIdx) => `
    <button class="game-option" data-orig="${origIdx}" data-display="${displayIdx}">
      ${round.sentences[origIdx]}
    </button>
  `).join('');

  const buttons = gameArea.querySelectorAll('.game-option');
  buttons.forEach(btn => {
    btn.addEventListener('click', async () => {
      // Disable all buttons
      buttons.forEach(b => b.disabled = true);

      const userPick = parseInt(btn.dataset.orig);
      totalPlayed++;

      // Compute model's answer
      const embeddings = await embedBatch(round.sentences);
      const matrix = pairwiseCosineSimilarity(embeddings);
      const modelOutlier = findModelOutlier(matrix);

      const isCorrect = userPick === modelOutlier;
      if (isCorrect) score++;
      updateScore();

      // Highlight buttons
      buttons.forEach(b => {
        const orig = parseInt(b.dataset.orig);
        if (orig === modelOutlier) {
          b.classList.add('correct');
        } else if (orig === userPick && !isCorrect) {
          b.classList.add('wrong');
        }
      });

      // Show feedback
      const difficulty = round.difficulty || 'medium';
      feedback.innerHTML = `
        <div style="padding:1rem; background:var(--bg); border-radius:var(--radius); margin-top:1rem;">
          <p style="font-weight:600; color:${isCorrect ? 'var(--success)' : 'var(--danger)'}">
            ${isCorrect ? 'Correct!' : 'Not quite!'}
          </p>
          <p style="color:var(--text-muted); margin-top:0.25rem; font-size:0.9rem;">
            The model identified "<em>${round.sentences[modelOutlier]}</em>" as the outlier
            — it had the lowest average similarity to the other sentences.
          </p>
          <p style="color:var(--text-muted); font-size:0.85rem; margin-top:0.25rem;">Difficulty: ${difficulty}</p>
          <button class="btn btn-primary" style="margin-top:0.75rem;" id="next-round-btn">
            ${currentRound + 1 < rounds.length ? 'Next Round' : 'See Results'}
          </button>
        </div>
      `;

      document.getElementById('next-round-btn').addEventListener('click', () => {
        currentRound++;
        showRound();
      });
    });
  });
}

export async function init() {
  const startBtn = document.getElementById('game-start-btn');

  await loadRounds();

  startBtn.addEventListener('click', () => {
    currentRound = 0;
    score = 0;
    totalPlayed = 0;
    rounds = shuffle(rounds);
    updateScore();
    startBtn.textContent = 'Restart';
    showRound();
  });
}
