// Tab navigation controller with lazy initialization

const initializedTabs = new Set();
const tabInitializers = {};

export function registerTab(name, initFn) {
  tabInitializers[name] = initFn;
}

export function setupTabs() {
  const buttons = document.querySelectorAll('.tab-btn');
  const panels = document.querySelectorAll('.tab-panel');

  buttons.forEach(btn => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.tab;

      // Update button states
      buttons.forEach(b => {
        b.classList.remove('active');
        b.setAttribute('aria-selected', 'false');
      });
      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');

      // Update panel visibility
      panels.forEach(p => p.classList.remove('active'));
      const panel = document.getElementById(`panel-${tab}`);
      if (panel) panel.classList.add('active');

      // Lazy-init on first activation
      if (!initializedTabs.has(tab) && tabInitializers[tab]) {
        initializedTabs.add(tab);
        tabInitializers[tab]();
      }
    });
  });
}

export function initActiveTab() {
  const activeBtn = document.querySelector('.tab-btn.active');
  if (activeBtn) {
    const tab = activeBtn.dataset.tab;
    if (!initializedTabs.has(tab) && tabInitializers[tab]) {
      initializedTabs.add(tab);
      tabInitializers[tab]();
    }
  }
}
