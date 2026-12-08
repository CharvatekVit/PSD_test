import { computeStats, loadExamHistory } from '../storage.js';
import { escapeHtml } from '../utils.js';

export function renderDashboard(container, ctx) {
  const { visibleQuestions, progress, categories, navigate, startPractice } = ctx;
  const stats = computeStats(visibleQuestions, progress, categories);
  const exams = loadExamHistory();

  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - stats.masteryPct / 100);

  const recentExamHtml =
    exams.length > 0
      ? `
      <div class="section-heading">
        <span>Poslední zkoušky</span>
        <span class="badge badge-num">${exams.length} záznamů</span>
      </div>
      <div class="card">
        <div class="review-list">
          ${exams
            .slice(0, 3)
            .map((e) => {
              const date = new Date(e.finishedAt).toLocaleDateString('cs-CZ', {
                day: '2-digit',
                month: '2-digit',
                hour: '2-digit',
                minute: '2-digit',
              });
              return `
                <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:6px 0;border-bottom:1px solid var(--border-subtle);">
                  <div>
                    <span class="badge ${e.passed ? 'badge-correct' : 'badge-wrong'}">${e.passed ? 'Úspěch' : 'Neúspěch'}</span>
                    <strong style="margin-left:8px;" class="mono">${e.scorePct} %</strong>
                    <span style="color:var(--text-secondary);font-size:0.86rem;margin-left:6px;">(${e.correct}/${e.total}, hranice ${e.threshold} %)</span>
                  </div>
                  <span style="color:var(--text-muted);font-size:0.8rem;" class="mono">${escapeHtml(date)}</span>
                </div>
              `;
            })
            .join('')}
        </div>
      </div>
    `
      : '';

  container.innerHTML = `
    <section class="card hero-card">
      <div class="hero-top">
        <div class="progress-ring-wrap">
          <div class="progress-ring" aria-label="Celkový pokrok ${stats.masteryPct} procent">
            <svg viewBox="0 0 84 84">
              <circle class="progress-ring-bg" cx="42" cy="42" r="${radius}"></circle>
              <circle
                class="progress-ring-val"
                cx="42"
                cy="42"
                r="${radius}"
                stroke-dasharray="${circumference.toFixed(2)}"
                stroke-dashoffset="${dashOffset.toFixed(2)}"
              ></circle>
            </svg>
            <div class="progress-ring-label">${stats.masteryPct}%</div>
          </div>
          <div class="hero-summary">
            <h1>Příprava na PSD</h1>
            <p>
              Zvládnuto <strong class="mono">${stats.mastered} / ${stats.total}</strong> otázek
              ${stats.attempted > 0 ? ` · úspěšnost <strong class="mono">${stats.accuracyPct} %</strong>` : ''}
            </p>
          </div>
        </div>
      </div>

      <div class="hero-cta-row">
        <button type="button" class="btn btn-primary btn-lg" id="dash-start-practice">
          ${stats.unseen > 0 && stats.attempted > 0 ? `Pokračovat v neprocvičených (${stats.unseen})` : 'Spustit procvičování'}
        </button>
        <button
          type="button"
          class="btn ${stats.wrongActive > 0 ? 'btn-danger' : 'btn-secondary'} btn-lg"
          id="dash-repeat-wrong"
          ${stats.wrongActive === 0 ? 'disabled' : ''}
        >
          Opakovat chyby (${stats.wrongActive})
        </button>
        <button type="button" class="btn btn-secondary btn-lg" id="dash-start-exam">
          Zkouškový test
        </button>
      </div>

      <div class="stat-strip">
        <div class="stat-tile">
          <span class="stat-value">${stats.mastered}<span style="color:var(--text-muted);font-size:0.9rem;">/${stats.total}</span></span>
          <span class="stat-label">Zvládnuto správně</span>
        </div>
        <div class="stat-tile">
          <span class="stat-value">${stats.accuracyPct}%</span>
          <span class="stat-label">Celková úspěšnost</span>
        </div>
        <div class="stat-tile">
          <span class="stat-value">${stats.streak}</span>
          <span class="stat-label">Aktuální série (max ${stats.bestStreak})</span>
        </div>
        <div class="stat-tile">
          <span class="stat-value">${stats.bookmarked}</span>
          <span class="stat-label">Uložené záložky</span>
        </div>
      </div>
    </section>

    <div class="section-heading">
      <span>Úspěšnost podle kategorií</span>
      <span style="font-size:0.8rem;font-weight:500;color:var(--text-muted);">Kliknutím procvičíš kategorii</span>
    </div>

    <section class="category-grid">
      ${stats.byCategory
        .map((c) => {
          const pct = c.total > 0 ? Math.round((c.mastered / c.total) * 100) : 0;
          const acc = c.attemptsSum > 0 ? Math.round((c.correctSum / c.attemptsSum) * 100) : null;
          return `
            <button type="button" class="category-card" data-category="${escapeHtml(c.name)}">
              <div class="category-card-head">
                <span class="category-card-title">${escapeHtml(c.name)}</span>
                <span class="category-card-pct">${pct}%</span>
              </div>
              <div class="progress-track">
                <div class="progress-fill ${pct === 100 ? 'is-success' : ''}" style="width:${pct}%"></div>
              </div>
              <div class="category-card-meta">
                <span>Zvládnuto <strong class="mono">${c.mastered}/${c.total}</strong>${c.wrong > 0 ? ` · <span style="color:var(--danger-text)">${c.wrong} ${c.wrong === 1 ? 'chyba' : c.wrong <= 4 ? 'chyby' : 'chyb'}</span>` : ''}</span>
                <span>${acc !== null ? `Úspěšnost ${acc} %` : 'Neprocvičeno'}</span>
              </div>
            </button>
          `;
        })
        .join('')}
    </section>

    <div class="section-heading">
      <span>Rychlé nástroje</span>
    </div>
    <div class="hero-cta-row">
      <button type="button" class="btn btn-secondary" id="dash-open-schematics">Vypínače ČSN &amp; Sítě TN (SVG)</button>
      <button type="button" class="btn btn-secondary" id="dash-open-browser">Fulltextový tahák</button>
      ${stats.bookmarked > 0 ? `<button type="button" class="btn btn-secondary" id="dash-open-bookmarks">Procvičit záložky (${stats.bookmarked})</button>` : ''}
    </div>

    ${recentExamHtml}
  `;

  container.querySelector('#dash-start-practice')?.addEventListener('click', () => {
    startPractice({
      filter: stats.unseen > 0 && stats.attempted > 0 ? 'unseen' : 'all',
      category: 'all',
    });
  });

  container.querySelector('#dash-repeat-wrong')?.addEventListener('click', () => {
    startPractice({ filter: 'wrong', category: 'all' });
  });

  container.querySelector('#dash-start-exam')?.addEventListener('click', () => {
    navigate('exam');
  });

  container.querySelector('#dash-open-schematics')?.addEventListener('click', () => {
    navigate('schematics');
  });

  container.querySelector('#dash-open-browser')?.addEventListener('click', () => {
    navigate('browser');
  });

  container.querySelector('#dash-open-bookmarks')?.addEventListener('click', () => {
    startPractice({ filter: 'bookmarked', category: 'all' });
  });

  container.querySelectorAll('.category-card').forEach((btn) => {
    btn.addEventListener('click', () => {
      startPractice({ filter: 'all', category: btn.dataset.category || 'all' });
    });
  });
}
