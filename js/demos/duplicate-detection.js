// Demo 4: Duplicate Detection
import { embedBatch } from '../model.js';
import { pairwiseCosineSimilarity } from '../utils.js';

const EXAMPLE_TEXTS = [
  "The weather today is sunny and warm.",
  "Machine learning is a subset of artificial intelligence.",
  "It's a beautiful sunny day with warm temperatures.",
  "Deep learning uses neural networks with many layers.",
  "I enjoy hiking in the mountains on weekends.",
  "AI and machine learning are transforming industries.",
  "The mountains are a great place for weekend hikes.",
  "Natural language processing helps computers understand text.",
  "Today's forecast calls for sunshine and pleasant warmth.",
  "NLP enables machines to process and analyze human language."
];

function drawHeatmap(matrix, labels, canvas) {
  const n = matrix.length;
  const cellSize = Math.min(50, Math.floor(500 / n));
  const labelSpace = 160;
  const width = labelSpace + n * cellSize + 10;
  const height = labelSpace + n * cellSize + 10;

  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#1a1d27';
  ctx.fillRect(0, 0, width, height);

  // Draw cells
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const val = matrix[i][j];
      const x = labelSpace + j * cellSize;
      const y = labelSpace + i * cellSize;

      // Color: interpolate from blue (0) -> yellow (0.5) -> red (1)
      let r, g, b;
      if (val < 0.5) {
        const t = val / 0.5;
        r = Math.round(30 + t * 225);
        g = Math.round(60 + t * 152);
        b = Math.round(180 - t * 130);
      } else {
        const t = (val - 0.5) / 0.5;
        r = Math.round(255 - t * 0);
        g = Math.round(212 - t * 105);
        b = Math.round(50 - t * 50);
      }

      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(x, y, cellSize - 1, cellSize - 1);

      // Show value in cell if big enough
      if (cellSize >= 30) {
        ctx.fillStyle = val > 0.7 ? '#000' : '#fff';
        ctx.font = '10px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(val.toFixed(2), x + cellSize / 2, y + cellSize / 2);
      }
    }
  }

  // Draw labels
  ctx.fillStyle = '#e4e6ed';
  ctx.font = '11px sans-serif';

  // Row labels (left)
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < n; i++) {
    const label = labels[i].length > 22 ? labels[i].slice(0, 19) + '...' : labels[i];
    ctx.fillText(label, labelSpace - 6, labelSpace + i * cellSize + cellSize / 2);
  }

  // Column labels (top, rotated)
  ctx.save();
  for (let j = 0; j < n; j++) {
    const label = labels[j].length > 22 ? labels[j].slice(0, 19) + '...' : labels[j];
    const x = labelSpace + j * cellSize + cellSize / 2;
    const y = labelSpace - 6;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-Math.PI / 4);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, 0);
    ctx.restore();
  }
  ctx.restore();
}

function findDuplicates(matrix, texts, threshold) {
  const pairs = [];
  for (let i = 0; i < matrix.length; i++) {
    for (let j = i + 1; j < matrix.length; j++) {
      if (matrix[i][j] >= threshold) {
        pairs.push({ i, j, score: matrix[i][j], textA: texts[i], textB: texts[j] });
      }
    }
  }
  pairs.sort((a, b) => b.score - a.score);
  return pairs;
}

function renderDuplicates(pairs, container) {
  if (pairs.length === 0) {
    container.innerHTML = '<p class="status-text">No duplicates found above the threshold.</p>';
    return;
  }

  container.innerHTML = `<h3 style="margin-bottom:0.75rem; font-size:1rem;">${pairs.length} duplicate pair${pairs.length > 1 ? 's' : ''} found</h3>` +
    pairs.map(p => `
      <div class="duplicate-pair">
        <div class="pair-score">${(p.score * 100).toFixed(1)}% similar</div>
        <div class="pair-texts">
          <span>${p.textA}</span>
          <span style="margin-top:0.25rem; color:var(--text)">${p.textB}</span>
        </div>
      </div>
    `).join('');
}

export async function init() {
  const textArea = document.getElementById('duplicate-texts');
  const thresholdSlider = document.getElementById('duplicate-threshold');
  const thresholdValue = document.getElementById('threshold-value');
  const loadBtn = document.getElementById('duplicate-load-btn');
  const detectBtn = document.getElementById('duplicate-btn');
  const heatmapCanvas = document.getElementById('heatmap-canvas');
  const resultsArea = document.getElementById('duplicate-results');

  let lastMatrix = null;
  let lastTexts = null;

  thresholdSlider.addEventListener('input', () => {
    thresholdValue.textContent = parseFloat(thresholdSlider.value).toFixed(2);
    // Re-render if we have cached results
    if (lastMatrix && lastTexts) {
      const pairs = findDuplicates(lastMatrix, lastTexts, parseFloat(thresholdSlider.value));
      renderDuplicates(pairs, resultsArea);
    }
  });

  loadBtn.addEventListener('click', () => {
    textArea.value = EXAMPLE_TEXTS.join('\n');
  });

  detectBtn.addEventListener('click', async () => {
    const lines = textArea.value.split('\n').map(l => l.trim()).filter(Boolean);
    if (lines.length < 2) {
      resultsArea.innerHTML = '<p class="status-text">Enter at least 2 sentences.</p>';
      return;
    }

    detectBtn.classList.add('loading');
    detectBtn.textContent = 'Analyzing...';

    const embeddings = await embedBatch(lines);
    const matrix = pairwiseCosineSimilarity(embeddings);

    lastMatrix = matrix;
    lastTexts = lines;

    drawHeatmap(matrix, lines, heatmapCanvas);

    const threshold = parseFloat(thresholdSlider.value);
    const pairs = findDuplicates(matrix, lines, threshold);
    renderDuplicates(pairs, resultsArea);

    detectBtn.classList.remove('loading');
    detectBtn.textContent = 'Detect Duplicates';
  });
}
