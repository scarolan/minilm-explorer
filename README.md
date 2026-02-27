# MiniLM Explorer

Interactive showcase of the **all-MiniLM-L6-v2** sentence embedding model running entirely in your browser. No server, no API keys, no build step.

**[Live Demo](https://scarolan.github.io/minilm-explorer/)**

## What is this?

MiniLM Explorer lets you experiment with sentence embeddings hands-on. The 22.7M-parameter model downloads once (~23 MB), runs via [Transformers.js](https://huggingface.co/docs/transformers.js), and produces 384-dimensional embeddings client-side.

## Demos

| Tab | What it does |
|-----|-------------|
| **Semantic Search** | Query an 80+ entry corpus — results ranked by meaning, not keywords |
| **Sentence Similarity** | Compare two sentences with a visual similarity gauge |
| **Text Clustering** | Group sentences by meaning with KMeans + PCA scatter plot |
| **Duplicate Detection** | Find near-duplicate pairs with an NxN heatmap and adjustable threshold |
| **Odd One Out** | Pick the outlier from 4 sentences — see if you can beat the model |

## Tech Stack

- Vanilla HTML/CSS/JS with ES modules — no build step
- [Transformers.js](https://huggingface.co/docs/transformers.js) v3 — runs the ONNX model in-browser
- [Chart.js](https://www.chartjs.org/) — bar charts and scatter plots
- Custom Canvas — pairwise similarity heatmap
- Custom KMeans++ and PCA — no external ML dependencies
- GitHub Pages via GitHub Actions

## Running Locally

Serve the repo with any static file server:

```bash
npx serve .
# or
python3 -m http.server
```

Open `http://localhost:3000` (or `:8000` for Python). The model downloads on first visit and is cached by the browser.

## Project Structure

```
index.html              # SPA shell with all 5 tab panels
css/style.css           # Dark theme, responsive layout
js/
  app.js                # Entry point
  model.js              # Singleton Transformers.js loader
  utils.js              # Cosine similarity utilities
  tabs.js               # Lazy-init tab navigation
  demos/
    semantic-search.js
    sentence-similarity.js
    text-clustering.js
    duplicate-detection.js
    odd-one-out.js
data/
  corpus.json           # 91 entries for semantic search
  examples.json         # Game rounds for Odd One Out
```
