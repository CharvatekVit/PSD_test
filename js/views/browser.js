import { getQuestionRecord, toggleBookmark } from '../storage.js';
import { renderSwitchSvg } from '../svg-diagrams.js';
import { escapeHtml, formatQuestionNumber, highlightText, normalizeText } from '../utils.js';

export function createBrowserController(ctx) {
  const state = {
    query: '',
    category: 'all',
    quickFilter: 'all', // 'all' | 'fixed' | 'wrong' | 'bookmarked'
    expandedIds: new Set(),
  };

  function getMatches() {
    const normQ = normalizeText(state.query);
    return ctx.visibleQuestions.filter((q) => {
      if (state.category !== 'all' && q.category !== state.category) return false;
      const rec = getQuestionRecord(ctx.progress, q.id);
      if (state.quickFilter === 'fixed' && !q.fixed && !q.warning) return false;
      if (state.quickFilter === 'wrong' && rec.lastCorrect !== false) return false;
      if (state.quickFilter === 'bookmarked' && !rec.bookmarked) return false;

      if (!normQ) return true;
      const hay = normalizeText(
        `${formatQuestionNumber(q)} ${q.question} ${q.options.join(' ')} ${q.note || ''} ${q.category}`
      );
      return hay.includes(normQ);
    });
  }

  function renderListOnly(listHost, countHost) {
    const matches = getMatches();
    if (countHost) {
      countHost.textContent = `Zobrazeno ${matches.length} z ${ctx.visibleQuestions.length} otázek`;
    }

    if (matches.length === 0) {
      listHost.innerHTML = `
        <div class="card empty-state">
          <h3>Nic nenalezeno</h3>
          <p>Zkus upravit hledaný výraz nebo zrušit filtr.</p>
        </div>
      `;
      return;
    }

    listHost.innerHTML = matches
      .map((q) => {
        const rec = getQuestionRecord(ctx.progress, q.id);
        const correctOpt = q.options[q.correctIndex];
        const expanded = state.expandedIds.has(q.id);
        const qNum = formatQuestionNumber(q);

        return `
          <article class="cheat-card" data-qid="${escapeHtml(q.id)}">
            <div class="question-meta">
              <div class="question-badges">
                <span class="badge badge-num">${escapeHtml(qNum)}</span>
                <span class="badge badge-category">${escapeHtml(q.category)}</span>
                ${q.fixed ? '<span class="badge badge-fixed">Opraveno oproti původnímu testu</span>' : ''}
                ${q.warning ? '<span class="badge badge-warning">Sporný klíč</span>' : ''}
                ${q.archived ? '<span class="badge badge-archived">Archivovaná</span>' : ''}
                ${rec.lastCorrect === false ? '<span class="badge badge-wrong">Chyba</span>' : ''}
              </div>
              <button
                type="button"
                class="bookmark-btn ${rec.bookmarked ? 'is-active' : ''}"
                data-bookmark-id="${escapeHtml(q.id)}"
                title="Přepnout záložku"
              >
                <span>${rec.bookmarked ? '★' : '☆'}</span>
              </button>
            </div>

            <p class="cheat-q">${highlightText(q.question, state.query)}</p>

            ${
              q.diagram === 'switch-3' || q.originalNumber === 150
                ? `<div class="question-diagram-box" style="padding:10px;">
                    ${renderSwitchSvg('switch-3', { ariaLabel: 'Trojpólový vypínač č. 3' })}
                   </div>`
                : ''
            }

            <div class="cheat-answer">
              ✓ ${highlightText(correctOpt, state.query)}
            </div>

            ${
              q.note
                ? `<div class="callout ${q.fixed ? 'callout-fixed' : 'callout-note'}" style="padding:10px 12px;">
                    ${highlightText(q.note, state.query)}
                   </div>`
                : ''
            }

            ${
              q.warning
                ? `<div class="callout callout-warning" style="padding:10px 12px;">
                    ${escapeHtml(q.warning)}
                   </div>`
                : ''
            }

            <div>
              <button type="button" class="btn btn-ghost btn-sm" data-expand-id="${escapeHtml(q.id)}">
                ${expanded ? 'Skrýt všechny možnosti ▲' : `Zobrazit všechny možnosti (${q.options.length}) ▼`}
              </button>
            </div>

            ${
              expanded
                ? `
              <ul class="cheat-all-options">
                ${q.options
                  .map(
                    (opt, idx) => `
                  <li class="${idx === q.correctIndex ? 'is-correct' : ''}">
                    ${highlightText(opt, state.query)}
                  </li>
                `
                  )
                  .join('')}
              </ul>
            `
                : ''
            }
          </article>
        `;
      })
      .join('');

    listHost.querySelectorAll('[data-bookmark-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        toggleBookmark(ctx.progress, btn.dataset.bookmarkId);
        renderListOnly(listHost, countHost);
      });
    });

    listHost.querySelectorAll('[data-expand-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.expandId;
        if (state.expandedIds.has(id)) state.expandedIds.delete(id);
        else state.expandedIds.add(id);
        renderListOnly(listHost, countHost);
      });
    });
  }

  function render(container) {
    const { categories } = ctx;

    container.innerHTML = `
      <div class="view-header">
        <div>
          <h1 class="view-title">Prohlížeč &amp; Tahák</h1>
          <p class="view-subtitle">Okamžité vyhledávání v otázkách, odpovědích i poznámkách bez ohledu na diakritiku</p>
        </div>
      </div>

      <section class="practice-controls">
        <div class="search-bar-wrap">
          <svg class="search-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="11" cy="11" r="7"></circle>
            <path d="m20 20-3.5-3.5"></path>
          </svg>
          <input
            type="search"
            id="browser-search-input"
            class="text-input search-input"
            placeholder="Hledej např. KNX, prepeti, UGR, 150, TN-C…"
            value="${escapeHtml(state.query)}"
            autocomplete="off"
          >
          ${
            state.query
              ? `<button type="button" class="search-clear" id="browser-search-clear" aria-label="Vymazat hledání">✕</button>`
              : ''
          }
        </div>

        <div class="chip-row">
          <button type="button" class="chip ${state.quickFilter === 'all' ? 'is-active' : ''}" data-qfilter="all">Vše</button>
          <button type="button" class="chip ${state.quickFilter === 'fixed' ? 'is-active' : ''}" data-qfilter="fixed">Opravené &amp; sporné</button>
          <button type="button" class="chip ${state.quickFilter === 'wrong' ? 'is-active' : ''}" data-qfilter="wrong">Chybné</button>
          <button type="button" class="chip ${state.quickFilter === 'bookmarked' ? 'is-active' : ''}" data-qfilter="bookmarked">★ Záložky</button>
        </div>

        <div class="practice-filter-bar">
          <select id="browser-category" class="select-control" aria-label="Kategorie">
            <option value="all" ${state.category === 'all' ? 'selected' : ''}>Všechny kategorie</option>
            ${categories
              .map(
                (cat) =>
                  `<option value="${escapeHtml(cat)}" ${state.category === cat ? 'selected' : ''}>${escapeHtml(cat)}</option>`
              )
              .join('')}
          </select>
          <span id="browser-result-count" style="font-size:0.84rem;color:var(--text-secondary);"></span>
        </div>
      </section>

      <div id="browser-list-host" class="browser-list"></div>
    `;

    const inputEl = container.querySelector('#browser-search-input');
    const listHost = container.querySelector('#browser-list-host');
    const countHost = container.querySelector('#browser-result-count');

    renderListOnly(listHost, countHost);

    inputEl?.addEventListener('input', (e) => {
      state.query = e.target.value;
      renderListOnly(listHost, countHost);
      const existingClear = container.querySelector('#browser-search-clear');
      if (state.query && !existingClear) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.id = 'browser-search-clear';
        btn.className = 'search-clear';
        btn.setAttribute('aria-label', 'Vymazat hledání');
        btn.textContent = '✕';
        btn.addEventListener('click', () => {
          state.query = '';
          inputEl.value = '';
          btn.remove();
          renderListOnly(listHost, countHost);
          inputEl.focus();
        });
        inputEl.parentElement.appendChild(btn);
      } else if (!state.query && existingClear) {
        existingClear.remove();
      }
    });

    container.querySelector('#browser-search-clear')?.addEventListener('click', () => {
      state.query = '';
      if (inputEl) {
        inputEl.value = '';
        inputEl.focus();
      }
      render(container);
    });

    container.querySelectorAll('[data-qfilter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.quickFilter = btn.dataset.qfilter;
        render(container);
      });
    });

    container.querySelector('#browser-category')?.addEventListener('change', (e) => {
      state.category = e.target.value;
      render(container);
    });
  }

  return { render };
}
