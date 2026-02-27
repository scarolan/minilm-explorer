// Entry point — kicks off model load and wires tab navigation
import { loadModel } from './model.js';
import { setupTabs, registerTab, initActiveTab } from './tabs.js';

// Register demo tabs (lazy-loaded)
registerTab('semantic-search', async () => {
  const { init } = await import('./demos/semantic-search.js');
  await init();
});

registerTab('sentence-similarity', async () => {
  const { init } = await import('./demos/sentence-similarity.js');
  await init();
});

registerTab('text-clustering', async () => {
  const { init } = await import('./demos/text-clustering.js');
  await init();
});

registerTab('duplicate-detection', async () => {
  const { init } = await import('./demos/duplicate-detection.js');
  await init();
});

registerTab('odd-one-out', async () => {
  const { init } = await import('./demos/odd-one-out.js');
  await init();
});

// Start model download immediately
loadModel();

// Wire up tab navigation
setupTabs();
initActiveTab();
