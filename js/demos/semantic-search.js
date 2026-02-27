// Demo 1: Semantic Search
import { embedBatch, embed } from '../model.js';
import { cosineSimilarity } from '../utils.js';

let corpusTexts = [];
let corpusEmbeddings = [];
let chart = null;

async function loadCorpus() {
  const res = await fetch('data/corpus.json');
  corpusTexts = await res.json();
}

async function embedCorpus(statusEl) {
  statusEl.textContent = `Embedding ${corpusTexts.length} corpus entries...`;
  corpusEmbeddings = await embedBatch(corpusTexts);
  statusEl.textContent = 'Corpus ready. Enter a query and click Search.';
}

async function search(query, topK = 10) {
  const queryEmb = await embed(query);
  const queryArr = Array.from(queryEmb);

  const scored = corpusTexts.map((text, i) => ({
    text,
    score: cosineSimilarity(queryArr, corpusEmbeddings[i])
  }));

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, topK);
}

function renderResults(results, container) {
  container.innerHTML = results.map(r => {
    const pct = (r.score * 100).toFixed(1);
    const color = r.score > 0.5 ? 'var(--success)' : r.score > 0.3 ? 'var(--warning)' : 'var(--text-muted)';
    return `<div class="result-item">
      <span class="result-text">${r.text}</span>
      <span class="result-score" style="color:${color}">${pct}%</span>
    </div>`;
  }).join('');
}

async function renderChart(results, canvas) {
  const { Chart, BarController, CategoryScale, LinearScale, BarElement, Tooltip } =
    await import('https://cdn.jsdelivr.net/npm/chart.js@4/+esm');

  Chart.register(BarController, CategoryScale, LinearScale, BarElement, Tooltip);

  const labels = results.map(r => r.text.length > 60 ? r.text.slice(0, 57) + '...' : r.text);
  const data = results.map(r => +(r.score * 100).toFixed(1));
  const colors = results.map(r =>
    r.score > 0.5 ? 'rgba(78,205,196,0.7)' : r.score > 0.3 ? 'rgba(255,212,59,0.7)' : 'rgba(139,143,163,0.5)'
  );

  if (chart) chart.destroy();

  chart = new Chart(canvas, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        data,
        backgroundColor: colors,
        borderRadius: 4,
      }]
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: ctx => `${ctx.raw}% similarity`
          }
        }
      },
      scales: {
        x: {
          min: 0,
          max: 100,
          ticks: { color: '#8b8fa3', callback: v => v + '%' },
          grid: { color: 'rgba(46,50,65,0.5)' }
        },
        y: {
          ticks: { color: '#e4e6ed', font: { size: 11 } },
          grid: { display: false }
        }
      }
    }
  });
}

export async function init() {
  const queryInput = document.getElementById('search-query');
  const searchBtn = document.getElementById('search-btn');
  const resultsArea = document.getElementById('search-results');
  const chartCanvas = document.getElementById('search-chart');

  // Show status while embedding corpus
  resultsArea.innerHTML = '<p class="status-text">Loading corpus...</p>';
  await loadCorpus();
  await embedCorpus(resultsArea.querySelector('.status-text') || resultsArea);

  async function doSearch() {
    const query = queryInput.value.trim();
    if (!query) return;

    searchBtn.classList.add('loading');
    searchBtn.textContent = 'Searching...';

    const results = await search(query);
    renderResults(results, resultsArea);

    // Set chart height based on result count
    chartCanvas.parentElement.style.height = `${results.length * 40 + 40}px`;
    await renderChart(results, chartCanvas);

    searchBtn.classList.remove('loading');
    searchBtn.textContent = 'Search';
  }

  searchBtn.addEventListener('click', doSearch);
  queryInput.addEventListener('keydown', e => {
    if (e.key === 'Enter') doSearch();
  });

  // Auto-run with pre-loaded example
  if (queryInput.value.trim()) {
    doSearch();
  }
}
