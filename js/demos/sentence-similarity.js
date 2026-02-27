// Demo 2: Sentence Similarity
import { embed } from '../model.js';
import { cosineSimilarity } from '../utils.js';

function getLabel(score) {
  if (score >= 0.8) return 'Very Similar';
  if (score >= 0.6) return 'Similar';
  if (score >= 0.4) return 'Somewhat Similar';
  if (score >= 0.2) return 'Different';
  return 'Very Different';
}

function getColor(score) {
  if (score >= 0.7) return 'var(--success)';
  if (score >= 0.4) return 'var(--warning)';
  return 'var(--danger)';
}

function renderGauge(score, container) {
  const pct = (score * 100).toFixed(1);
  const label = getLabel(score);
  const color = getColor(score);

  container.innerHTML = `
    <div class="gauge-container">
      <div class="gauge-track">
        <div class="gauge-needle" style="left: calc(${score * 100}% - 2px)"></div>
      </div>
      <div class="gauge-score" style="color: ${color}">${pct}%</div>
      <div class="gauge-label">${label}</div>
    </div>
  `;
}

export async function init() {
  const sentenceA = document.getElementById('sentence-a');
  const sentenceB = document.getElementById('sentence-b');
  const compareBtn = document.getElementById('similarity-btn');
  const resultArea = document.getElementById('similarity-result');

  async function doCompare() {
    const a = sentenceA.value.trim();
    const b = sentenceB.value.trim();
    if (!a || !b) return;

    compareBtn.classList.add('loading');
    compareBtn.textContent = 'Comparing...';

    const [embA, embB] = await Promise.all([embed(a), embed(b)]);
    const score = cosineSimilarity(Array.from(embA), Array.from(embB));

    renderGauge(score, resultArea);

    compareBtn.classList.remove('loading');
    compareBtn.textContent = 'Compare';
  }

  compareBtn.addEventListener('click', doCompare);

  // Auto-run with pre-loaded examples
  if (sentenceA.value.trim() && sentenceB.value.trim()) {
    doCompare();
  }
}
