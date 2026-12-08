import {
  exportBackupPayload,
  importBackupPayload,
  loadProgress,
  loadSettings,
  resetAllProgress,
  saveSettings,
} from './storage.js';
import { showToast } from './utils.js';
import { renderDashboard } from './views/dashboard.js';
import { createPracticeController } from './views/practice.js';
import { createExamController } from './views/exam.js';
import { createBrowserController } from './views/browser.js';
import { createSchematicsController } from './views/schematics.js';

const VALID_VIEWS = ['dashboard', 'practice', 'exam', 'browser', 'schematics'];

const appState = {
  allQuestions: [],
  categories: [],
  progress: loadProgress(),
  settings: loadSettings(),
  activeView: 'dashboard',
};

const mainEl = document.getElementById('app-main');
const modalEl = document.getElementById('settings-modal');

function getVisibleQuestions() {
  if (appState.settings.showArchived) return appState.allQuestions;
  return appState.allQuestions.filter((q) => !q.archived);
}

function applyTheme(theme) {
  const safeTheme = theme === 'light' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', safeTheme);
  const meta = document.getElementById('meta-theme-color');
  if (meta) meta.setAttribute('content', safeTheme === 'light' ? '#f5f6f8' : '#0d1117');
}

const ctx = {
  get visibleQuestions() {
    return getVisibleQuestions();
  },
  get categories() {
    return appState.categories;
  },
  get progress() {
    return appState.progress;
  },
  get settings() {
    return appState.settings;
  },
  navigate(view) {
    navigateTo(view);
  },
  startPractice(opts) {
    practiceCtrl.configure(opts);
    navigateTo('practice');
  },
};

const practiceCtrl = createPracticeController(ctx);
const examCtrl = createExamController(ctx);
const browserCtrl = createBrowserController(ctx);
const schematicsCtrl = createSchematicsController();

function updateNavActive(view) {
  document.querySelectorAll('[data-nav]').forEach((el) => {
    if (el.classList.contains('brand')) return;
    el.classList.toggle('is-active', el.dataset.nav === view);
  });
}

function renderActiveView() {
  updateNavActive(appState.activeView);
  window.scrollTo({ top: 0, behavior: 'instant' });

  switch (appState.activeView) {
    case 'dashboard':
      renderDashboard(mainEl, ctx);
      break;
    case 'practice':
      practiceCtrl.ensureReady();
      practiceCtrl.render(mainEl);
      break;
    case 'exam':
      examCtrl.render(mainEl);
      break;
    case 'browser':
      browserCtrl.render(mainEl);
      break;
    case 'schematics':
      schematicsCtrl.render(mainEl);
      break;
    default:
      renderDashboard(mainEl, ctx);
  }
}

function navigateTo(view, { updateHash = true } = {}) {
  const safeView = VALID_VIEWS.includes(view) ? view : 'dashboard';
  if (appState.activeView === 'exam' && safeView !== 'exam') {
    examCtrl.cleanup();
  }
  appState.activeView = safeView;
  if (updateHash && window.location.hash !== `#${safeView}`) {
    window.history.replaceState(null, '', `#${safeView}`);
  }
  renderActiveView();
}

/* ==========================================================================
   Settings Modal & Backup Handlers
   ========================================================================== */
function syncSettingsUI() {
  document.getElementById('setting-dark-mode').checked = appState.settings.theme === 'dark';
  document.getElementById('setting-show-archived').checked = Boolean(appState.settings.showArchived);
  document.getElementById('setting-shuffle-questions').checked = Boolean(appState.settings.shuffleQuestions);
  document.getElementById('setting-shuffle-options').checked = Boolean(appState.settings.shuffleOptions);
}

function openSettingsModal() {
  syncSettingsUI();
  modalEl.hidden = false;
}

function closeSettingsModal() {
  modalEl.hidden = true;
}

function bindGlobalEvents() {
  // Navigation clicks
  document.querySelectorAll('[data-nav]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      navigateTo(el.dataset.nav);
    });
  });

  // Hash navigation
  window.addEventListener('hashchange', () => {
    const hashView = window.location.hash.replace(/^#/, '');
    if (VALID_VIEWS.includes(hashView) && hashView !== appState.activeView) {
      navigateTo(hashView, { updateHash: false });
    }
  });

  // Theme toggle button in topbar
  document.getElementById('btn-theme-toggle')?.addEventListener('click', () => {
    appState.settings.theme = appState.settings.theme === 'dark' ? 'light' : 'dark';
    saveSettings(appState.settings);
    applyTheme(appState.settings.theme);
    syncSettingsUI();
  });

  // Settings modal open/close
  document.getElementById('btn-settings')?.addEventListener('click', openSettingsModal);
  document.getElementById('btn-close-settings')?.addEventListener('click', closeSettingsModal);
  modalEl?.addEventListener('click', (e) => {
    if (e.target === modalEl) closeSettingsModal();
  });

  // Settings toggles
  document.getElementById('setting-dark-mode')?.addEventListener('change', (e) => {
    appState.settings.theme = e.target.checked ? 'dark' : 'light';
    saveSettings(appState.settings);
    applyTheme(appState.settings.theme);
  });

  document.getElementById('setting-show-archived')?.addEventListener('change', (e) => {
    appState.settings.showArchived = e.target.checked;
    saveSettings(appState.settings);
    practiceCtrl.rebuildOnDataChange();
    renderActiveView();
    showToast(e.target.checked ? 'Archivované otázky (#105, #143) zobrazeny.' : 'Archivované otázky skryty.');
  });

  document.getElementById('setting-shuffle-questions')?.addEventListener('change', (e) => {
    appState.settings.shuffleQuestions = e.target.checked;
    saveSettings(appState.settings);
    practiceCtrl.rebuildOnDataChange();
    if (appState.activeView === 'practice') renderActiveView();
  });

  document.getElementById('setting-shuffle-options')?.addEventListener('change', (e) => {
    appState.settings.shuffleOptions = e.target.checked;
    saveSettings(appState.settings);
    practiceCtrl.rebuildOnDataChange();
    if (appState.activeView === 'practice') renderActiveView();
  });

  // Export JSON
  document.getElementById('btn-export-progress')?.addEventListener('click', () => {
    const payload = exportBackupPayload(appState.progress, appState.settings);
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateTag = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `psd-test-progres-${dateTag}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('Progres exportován do JSON souboru.');
  });

  // Import JSON
  document.getElementById('input-import-progress')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const { progress, settings } = importBackupPayload(text);
      appState.progress = progress;
      if (settings) {
        appState.settings = settings;
        applyTheme(appState.settings.theme);
      }
      syncSettingsUI();
      practiceCtrl.rebuildOnDataChange();
      renderActiveView();
      closeSettingsModal();
      showToast('Progres byl úspěšně importován.');
    } catch (err) {
      showToast(`Chyba importu: ${err.message}`);
    }
  });

  // Reset stats
  document.getElementById('btn-reset-progress')?.addEventListener('click', () => {
    const confirmed = window.confirm(
      'Opravdu chceš trvale smazat veškerý pokrok, statistiky i uložené záložky?'
    );
    if (!confirmed) return;
    appState.progress = resetAllProgress();
    practiceCtrl.rebuildOnDataChange();
    renderActiveView();
    closeSettingsModal();
    showToast('Statistiky a pokrok byly vynulovány.');
  });

  // Keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modalEl.hidden) {
      closeSettingsModal();
      return;
    }
    if (!modalEl.hidden) return;

    if (appState.activeView === 'practice') {
      practiceCtrl.handleKeyDown(e, mainEl);
    } else if (appState.activeView === 'exam') {
      examCtrl.handleKeyDown(e, mainEl);
    } else if (appState.activeView === 'schematics') {
      schematicsCtrl.handleKeyDown(e, mainEl);
    }
  });
}

async function init() {
  applyTheme(appState.settings.theme);
  bindGlobalEvents();

  try {
    const res = await fetch('./data/questions.json');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const payload = await res.json();

    appState.allQuestions = Array.isArray(payload.questions) ? payload.questions : [];
    appState.categories =
      payload.meta && Array.isArray(payload.meta.categories)
        ? payload.meta.categories
        : Array.from(new Set(appState.allQuestions.map((q) => q.category)));

    const initialHash = window.location.hash.replace(/^#/, '');
    const initialView = VALID_VIEWS.includes(initialHash) ? initialHash : 'dashboard';
    navigateTo(initialView, { updateHash: false });
  } catch (err) {
    mainEl.innerHTML = `
      <div class="card empty-state">
        <h3>Nepodařilo se načíst otázky</h3>
        <p>Chyba při načítání <code>./data/questions.json</code>: ${err.message}</p>
        <p style="font-size:0.84rem;color:var(--text-muted);">
          Pokud otevíráš aplikaci lokálně, spusť ji přes HTTP server (např. <code>python3 -m http.server</code>).
        </p>
      </div>
    `;
  }
}

init();
