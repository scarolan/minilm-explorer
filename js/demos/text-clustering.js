// Demo 3: Text Clustering
import { embedBatch } from '../model.js';

const CLUSTER_COLORS = [
  'rgba(108,140,255,0.8)', 'rgba(78,205,196,0.8)', 'rgba(255,107,107,0.8)',
  'rgba(255,212,59,0.8)', 'rgba(81,207,102,0.8)', 'rgba(204,142,255,0.8)',
  'rgba(255,159,67,0.8)', 'rgba(116,185,255,0.8)', 'rgba(255,118,117,0.8)',
  'rgba(85,239,196,0.8)'
];

const EXAMPLE_TEXTS = [
  "Dogs are loyal companions and popular pets.",
  "Cats are independent and low-maintenance animals.",
  "Golden retrievers are great family dogs.",
  "Python is a versatile programming language.",
  "JavaScript runs in web browsers.",
  "Rust focuses on memory safety and performance.",
  "The sun is a medium-sized star.",
  "Mars has a thin atmosphere of carbon dioxide.",
  "Jupiter is the largest planet in our solar system.",
  "Hamsters are small rodents kept as pets.",
  "TypeScript adds static typing to JavaScript.",
  "Saturn is famous for its prominent ring system."
];

// Simple KMeans implementation
function kmeans(data, k, maxIter = 50) {
  const n = data.length;
  const dim = data[0].length;

  // Initialize centroids using k-means++ style: pick first randomly, rest by distance
  const centroids = [];
  centroids.push([...data[Math.floor(Math.random() * n)]]);

  for (let c = 1; c < k; c++) {
    const dists = data.map(point => {
      const minDist = Math.min(...centroids.map(cent =>
        point.reduce((sum, v, i) => sum + (v - cent[i]) ** 2, 0)
      ));
      return minDist;
    });
    const total = dists.reduce((a, b) => a + b, 0);
    let r = Math.random() * total;
    let idx = 0;
    for (let i = 0; i < n; i++) {
      r -= dists[i];
      if (r <= 0) { idx = i; break; }
    }
    centroids.push([...data[idx]]);
  }

  let assignments = new Array(n).fill(0);

  for (let iter = 0; iter < maxIter; iter++) {
    // Assign points to nearest centroid
    const newAssignments = data.map(point => {
      let minDist = Infinity, minIdx = 0;
      centroids.forEach((cent, ci) => {
        const dist = point.reduce((sum, v, i) => sum + (v - cent[i]) ** 2, 0);
        if (dist < minDist) { minDist = dist; minIdx = ci; }
      });
      return minIdx;
    });

    // Check convergence
    if (newAssignments.every((a, i) => a === assignments[i])) break;
    assignments = newAssignments;

    // Update centroids
    for (let c = 0; c < k; c++) {
      const members = data.filter((_, i) => assignments[i] === c);
      if (members.length === 0) continue;
      for (let d = 0; d < dim; d++) {
        centroids[c][d] = members.reduce((sum, p) => sum + p[d], 0) / members.length;
      }
    }
  }

  return assignments;
}

// Simple PCA to 2D
function pca2d(data) {
  const n = data.length;
  const dim = data[0].length;

  // Center the data
  const mean = new Array(dim).fill(0);
  data.forEach(row => row.forEach((v, i) => mean[i] += v));
  mean.forEach((_, i) => mean[i] /= n);

  const centered = data.map(row => row.map((v, i) => v - mean[i]));

  // Power iteration for top 2 principal components
  function powerIteration(mat, deflated) {
    const d = mat[0].length;
    let vec = Array.from({ length: d }, () => Math.random() - 0.5);
    for (let iter = 0; iter < 100; iter++) {
      // Compute A^T * A * vec
      const proj = mat.map(row => row.reduce((s, v, i) => s + v * vec[i], 0));
      const newVec = new Array(d).fill(0);
      mat.forEach((row, ri) => row.forEach((v, ci) => newVec[ci] += v * proj[ri]));
      const norm = Math.sqrt(newVec.reduce((s, v) => s + v * v, 0));
      vec = newVec.map(v => v / (norm || 1));
    }
    return vec;
  }

  const pc1 = powerIteration(centered);
  const proj1 = centered.map(row => row.reduce((s, v, i) => s + v * pc1[i], 0));

  // Deflate
  const deflated = centered.map((row, ri) =>
    row.map((v, ci) => v - proj1[ri] * pc1[ci])
  );

  const pc2 = powerIteration(deflated);
  const proj2 = deflated.map(row => row.reduce((s, v, i) => s + v * pc2[i], 0));

  return proj1.map((x, i) => ({ x, y: proj2[i] }));
}

let chart = null;

async function renderChart(points2d, assignments, texts, canvas) {
  const { Chart, ScatterController, CategoryScale, LinearScale, PointElement, Tooltip } =
    await import('https://cdn.jsdelivr.net/npm/chart.js@4/+esm');

  Chart.register(ScatterController, CategoryScale, LinearScale, PointElement, Tooltip);

  const k = Math.max(...assignments) + 1;
  const datasets = [];

  for (let c = 0; c < k; c++) {
    const clusterPoints = points2d
      .map((p, i) => assignments[i] === c ? { ...p, text: texts[i] } : null)
      .filter(Boolean);

    datasets.push({
      label: `Cluster ${c + 1}`,
      data: clusterPoints,
      backgroundColor: CLUSTER_COLORS[c % CLUSTER_COLORS.length],
      pointRadius: 8,
      pointHoverRadius: 12,
    });
  }

  if (chart) chart.destroy();

  canvas.parentElement.style.height = '350px';

  chart = new Chart(canvas, {
    type: 'scatter',
    data: { datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        tooltip: {
          callbacks: {
            label: ctx => {
              const d = ctx.raw;
              const txt = d.text.length > 50 ? d.text.slice(0, 47) + '...' : d.text;
              return `${ctx.dataset.label}: ${txt}`;
            }
          }
        }
      },
      scales: {
        x: { ticks: { color: '#8b8fa3' }, grid: { color: 'rgba(46,50,65,0.5)' }, title: { display: true, text: 'PC1', color: '#8b8fa3' } },
        y: { ticks: { color: '#8b8fa3' }, grid: { color: 'rgba(46,50,65,0.5)' }, title: { display: true, text: 'PC2', color: '#8b8fa3' } }
      }
    }
  });
}

function renderClusterList(texts, assignments, container) {
  const k = Math.max(...assignments) + 1;
  let html = '';
  for (let c = 0; c < k; c++) {
    const members = texts.filter((_, i) => assignments[i] === c);
    html += `<div class="cluster-group">
      <h4 style="background:${CLUSTER_COLORS[c % CLUSTER_COLORS.length]}; color:#000">Cluster ${c + 1} (${members.length})</h4>
      <ul>${members.map(t => `<li>${t}</li>`).join('')}</ul>
    </div>`;
  }
  container.innerHTML = html;
}

export async function init() {
  const textArea = document.getElementById('cluster-texts');
  const kInput = document.getElementById('cluster-k');
  const loadBtn = document.getElementById('cluster-load-btn');
  const clusterBtn = document.getElementById('cluster-btn');
  const chartCanvas = document.getElementById('cluster-chart');
  const resultsArea = document.getElementById('cluster-results');

  loadBtn.addEventListener('click', () => {
    textArea.value = EXAMPLE_TEXTS.join('\n');
  });

  clusterBtn.addEventListener('click', async () => {
    const lines = textArea.value.split('\n').map(l => l.trim()).filter(Boolean);
    if (lines.length < 3) {
      resultsArea.innerHTML = '<p class="status-text">Enter at least 3 sentences.</p>';
      return;
    }

    const k = Math.min(parseInt(kInput.value) || 3, lines.length);

    clusterBtn.classList.add('loading');
    clusterBtn.textContent = 'Clustering...';

    const embeddings = await embedBatch(lines);
    const assignments = kmeans(embeddings, k);
    const points2d = pca2d(embeddings);

    await renderChart(points2d, assignments, lines, chartCanvas);
    renderClusterList(lines, assignments, resultsArea);

    clusterBtn.classList.remove('loading');
    clusterBtn.textContent = 'Cluster';
  });
}
