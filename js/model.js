// Singleton model loader for all-MiniLM-L6-v2 via Transformers.js v3
import { pipeline } from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3';

let extractor = null;
let loadingPromise = null;

function updateProgress(percent, message) {
  const bar = document.getElementById('progress-bar');
  const text = document.getElementById('progress-text');
  if (bar) bar.style.width = `${percent}%`;
  if (text) text.textContent = message;
}

export async function loadModel() {
  if (extractor) return extractor;
  if (loadingPromise) return loadingPromise;

  loadingPromise = (async () => {
    updateProgress(10, 'Loading model files...');

    extractor = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2', {
      progress_callback: (progress) => {
        if (progress.status === 'progress' && progress.progress != null) {
          const pct = Math.round(progress.progress);
          updateProgress(Math.max(10, pct), `Downloading: ${pct}%`);
        } else if (progress.status === 'ready') {
          updateProgress(100, 'Model ready!');
        }
      }
    });

    // Hide overlay
    const overlay = document.getElementById('loading-overlay');
    if (overlay) {
      overlay.classList.add('hidden');
      setTimeout(() => overlay.remove(), 500);
    }

    return extractor;
  })();

  return loadingPromise;
}

// Embed a single text, returns Float32Array of length 384
export async function embed(text) {
  const model = await loadModel();
  const output = await model(text, { pooling: 'mean', normalize: true });
  return output.data;
}

// Embed multiple texts in batches, yielding to UI between batches
export async function embedBatch(texts, batchSize = 8) {
  const model = await loadModel();
  const embeddings = [];

  for (let i = 0; i < texts.length; i += batchSize) {
    const batch = texts.slice(i, i + batchSize);
    const outputs = await Promise.all(
      batch.map(t => model(t, { pooling: 'mean', normalize: true }))
    );
    embeddings.push(...outputs.map(o => Array.from(o.data)));
    // Yield to UI
    await new Promise(r => requestAnimationFrame(r));
  }

  return embeddings;
}
