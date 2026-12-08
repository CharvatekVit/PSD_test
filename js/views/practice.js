import { getQuestionRecord, recordAnswer, toggleBookmark } from '../storage.js';
import { renderSwitchSvg } from '../svg-diagrams.js';
import { escapeHtml, formatQuestionNumber, prepareOptions, shuffleArray } from '../utils.js';

export function createPracticeController(ctx) {
  const state = {
    filter: 'all', // 'all' | 'unseen' | 'wrong' | 'bookmarked' | 'custom'
    category: 'all',
    customIds: null,
    customLabel: '',
    deck: [],
    index: 0,
    currentOptions: [],
    answeredOptionIdx: null, // index within currentOptions
    sessionCorrect: 0,
    sessionTotal: 0,
  };

  function getFilteredPool(filter, category, customIds) {
    const { visibleQuestions, progress } = ctx;
    if (filter === 'custom' && Array.isArray(customIds)) {
      const idSet = new Set(customIds);
      return visibleQuestions.filter((q) => idSet.has(q.id));
    }

    return visibleQuestions.filter((q) => {
      if (category !== 'all' && q.category !== category) return false;
      const rec = progress.questions[q.id];
      const tries = rec ? (rec.correct || 0) + (rec.wrong || 0) : 0;
      if (filter === 'unseen') return tries === 0;
      if (filter === 'wrong') return rec && rec.lastCorrect === false;
      if (filter === 'bookmarked') return rec && rec.bookmarked === true;
      return true;
    });
  }

  function buildDeck({ resetStats = false } = {}) {
    const pool = getFilteredPool(state.filter, state.category, state.customIds);
    state.deck = ctx.settings.shuffleQuestions ? shuffleArray(pool) : pool.slice();
    state.index = 0;
    state.answeredOptionIdx = null;
    if (resetStats) {
      state.sessionCorrect = 0;
      state.sessionTotal = 0;
    }
    prepareCurrent();
  }

  function prepareCurrent() {
    const q = state.deck[state.index];
    if (!q) {
      state.currentOptions = [];
      state.answeredOptionIdx = null;
      return;
    }
    state.currentOptions = prepareOptions(q, ctx.settings.shuffleOptions);
    state.answeredOptionIdx = null;
  }

  function configure({ filter = 'all', category = 'all', customIds = null, customLabel = '' } = {}) {
    state.filter = filter;
    state.category = category;
    state.customIds = customIds;
    state.customLabel = customLabel;
    buildDeck({ resetStats: true });
  }

  function answerAt(optIdx, container) {
    if (state.answeredOptionIdx !== null) return;
    const q = state.deck[state.index];
    const opt = state.currentOptions[optIdx];
    if (!q || !opt) return;

    state.answeredOptionIdx = optIdx;
    state.sessionTotal += 1;
    if (opt.isCorrect) state.sessionCorrect += 1;
    recordAnswer(ctx.progress, q.id, opt.isCorrect);
    render(container);
  }

  function nextQuestion(container) {
    if (state.deck.length === 0) return;
    if (state.index < state.deck.length - 1) {
      state.index += 1;
      prepareCurrent();
    } else {
      // Deck finished -> reshuffle remaining pool
      buildDeck({ resetStats: false });
    }
    render(container);
  }

  function prevQuestion(container) {
    if (state.index > 0) {
      state.index -= 1;
      prepareCurrent();
      render(container);
    }
  }

  function handleKeyDown(e, container) {
    if (e.target && ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;
    const q = state.deck[state.index];
    if (!q) return;

    // 1-9 answer shortcuts (prompt specifies 1-6, support up to 9 for #150 which has 9 choices)
    if (/^[1-9]$/.test(e.key) && state.answeredOptionIdx === null) {
      const idx = Number(e.key) - 1;
      if (idx < state.currentOptions.length) {
        e.preventDefault();
        answerAt(idx, container);
      }
      return;
    }

    if ((e.key === 'Enter' || e.key === ' ') && state.answeredOptionIdx !== null) {
      e.preventDefault();
      nextQuestion(container);
    }
  }

  function render(container) {
    const { visibleQuestions, progress, categories } = ctx;

    // Count badges for filters (within selected category)
    const countFor = (f) => getFilteredPool(f, state.category, null).length;
    const cAll = countFor('all');
    const cUnseen = countFor('unseen');
    const cWrong = countFor('wrong');
    const cBookmarked = countFor('bookmarked');

    const q = state.deck[state.index];
    const isAnswered = state.answeredOptionIdx !== null;

    let cardHtml = '';
    if (!q) {
      cardHtml = `
        <div class="card empty-state">
          <h3>V tomto filtru už nejsou žádné otázky</h3>
          <p>
            ${
              state.filter === 'wrong'
                ? 'Skvělá práce! Všechny chybné otázky v tomto výběru jsou opravené.'
                : state.filter === 'bookmarked'
                  ? 'Zatím nemáš žádné uložené záložky v této kategorii.'
                  : 'Zkus vybrat jiný filtr nebo kategorii.'
            }
          </p>
          <button type="button" class="btn btn-primary" id="practice-reset-filter">Zobrazit všechny otázky</button>
        </div>
      `;
    } else {
      const rec = getQuestionRecord(progress, q.id);
      const isLast = state.index === state.deck.length - 1;
      const pct = Math.round(((state.index + 1) / state.deck.length) * 100);

      // Automatic SVG schematic for #150 (3-pole switch č. 3)
      const diagramHtml =
        q.diagram === 'switch-3' || q.originalNumber === 150
          ? `
          <div class="question-diagram-box">
            ${renderSwitchSvg('switch-3', { ariaLabel: 'Schématická značka spínače k otázce 150' })}
            <span class="question-diagram-caption">Schématická značka dle ČSN (otázka #150)</span>
          </div>
        `
          : '';

      const optionsHtml = state.currentOptions
        .map((opt, idx) => {
          let cls = 'option-btn';
          let statusTxt = '';
          if (isAnswered) {
            if (opt.isCorrect) {
              cls += ' is-correct';
              statusTxt = '✓ Správně';
            } else if (idx === state.answeredOptionIdx) {
              cls += ' is-wrong';
              statusTxt = '✕ Chyba';
            } else {
              cls += ' is-dimmed';
            }
          }
          return `
            <button type="button" class="${cls}" data-opt-idx="${idx}" ${isAnswered ? 'disabled' : ''}>
              <span class="option-key">${idx + 1}</span>
              <span class="option-label">${escapeHtml(opt.text)}</span>
              ${statusTxt ? `<span class="option-status">${statusTxt}</span>` : ''}
            </button>
          `;
        })
        .join('');

      let feedbackHtml = '';
      if (isAnswered) {
        const blocks = [];
        if (q.fixed && q.note) {
          blocks.push(`
            <div class="callout callout-fixed">
              <span class="callout-title">Opraveno oproti původnímu testu</span>
              ${escapeHtml(q.note)}
            </div>
          `);
        } else if (q.note) {
          blocks.push(`
            <div class="callout callout-note">
              <span class="callout-title">Poznámka / Vzorec</span>
              ${escapeHtml(q.note)}
            </div>
          `);
        }

        if (q.warning) {
          blocks.push(`
            <div class="callout callout-warning">
              <span class="callout-title">Sporný klíč</span>
              ${escapeHtml(q.warning)}
            </div>
          `);
        }

        if (blocks.length > 0) {
          feedbackHtml = `<div class="feedback-stack">${blocks.join('')}</div>`;
        }
      }

      cardHtml = `
        <div class="session-bar">
          <span>
            Otázka <strong class="mono">${state.index + 1} / ${state.deck.length}</strong>
            ${state.sessionTotal > 0 ? ` · v této sérii <strong class="mono">${state.sessionCorrect}/${state.sessionTotal}</strong>` : ''}
          </span>
          <button type="button" class="btn btn-ghost btn-sm" id="practice-reshuffle">Zamíchat znovu</button>
        </div>

        <div class="progress-track" style="margin-bottom:14px;">
          <div class="progress-fill" style="width:${pct}%"></div>
        </div>

        <article class="card question-card">
          <div class="question-meta">
            <div class="question-badges">
              <span class="badge badge-num">${escapeHtml(formatQuestionNumber(q))}</span>
              <span class="badge badge-category">${escapeHtml(q.category)}</span>
              ${q.fixed ? '<span class="badge badge-fixed">Opraveno oproti původnímu testu</span>' : ''}
              ${q.warning ? '<span class="badge badge-warning">Sporný klíč</span>' : ''}
              ${q.archived ? '<span class="badge badge-archived">Archivovaná</span>' : ''}
            </div>
            <button
              type="button"
              class="bookmark-btn ${rec.bookmarked ? 'is-active' : ''}"
              id="practice-bookmark"
              aria-pressed="${rec.bookmarked ? 'true' : 'false'}"
              title="Uložit do záložek"
            >
              <span>${rec.bookmarked ? '★' : '☆'}</span>
              <span>${rec.bookmarked ? 'V záložkách' : 'Záložka'}</span>
            </button>
          </div>

          <h2 class="question-text">${escapeHtml(q.question)}</h2>

          ${diagramHtml}

          <div class="options-list">
            ${optionsHtml}
          </div>

          ${feedbackHtml}

          <div class="question-footer">
            <div style="display:flex;gap:8px;">
              <button type="button" class="btn btn-secondary btn-sm" id="practice-prev" ${state.index === 0 ? 'disabled' : ''}>← Předchozí</button>
              <button type="button" class="btn ${isAnswered ? 'btn-primary' : 'btn-secondary'}" id="practice-next">
                ${isLast ? (isAnswered ? 'Začít nové kolo ↻' : 'Přeskočit') : isAnswered ? 'Další otázka →' : 'Přeskočit →'}
              </button>
            </div>
            <div class="kbd-hints">
              <span><span class="kbd">1</span>–<span class="kbd">${Math.min(9, state.currentOptions.length)}</span> odpověď</span>
              <span><span class="kbd">Enter</span> / <span class="kbd">Mezerník</span> další</span>
            </div>
          </div>
        </article>
      `;
    }

    const customChip =
      state.filter === 'custom'
        ? `<button type="button" class="chip is-active" data-filter="custom">${escapeHtml(state.customLabel || 'Vybrané chyby')} <span class="chip-count">${state.deck.length}</span></button>`
        : '';

    container.innerHTML = `
      <div class="view-header">
        <div>
          <h1 class="view-title">Procvičování</h1>
          <p class="view-subtitle">Okamžitá zpětná vazba, vzorce a chytré opakování</p>
        </div>
      </div>

      <section class="practice-controls">
        <div class="chip-row" role="group" aria-label="Filtr otázek">
          ${customChip}
          <button type="button" class="chip ${state.filter === 'all' ? 'is-active' : ''}" data-filter="all">
            Všechny <span class="chip-count">${cAll}</span>
          </button>
          <button type="button" class="chip ${state.filter === 'unseen' ? 'is-active' : ''}" data-filter="unseen">
            Neprocvičené <span class="chip-count">${cUnseen}</span>
          </button>
          <button type="button" class="chip ${state.filter === 'wrong' ? 'is-active' : ''}" data-filter="wrong">
            Chyby <span class="chip-count">${cWrong}</span>
          </button>
          <button type="button" class="chip ${state.filter === 'bookmarked' ? 'is-active' : ''}" data-filter="bookmarked">
            ★ Záložky <span class="chip-count">${cBookmarked}</span>
          </button>
        </div>

        <div class="practice-filter-bar">
          <select id="practice-category" class="select-control" aria-label="Filtrovat podle kategorie">
            <option value="all" ${state.category === 'all' ? 'selected' : ''}>Všechny kategorie (${visibleQuestions.length})</option>
            ${categories
              .map((cat) => {
                const n = visibleQuestions.filter((item) => item.category === cat).length;
                return `<option value="${escapeHtml(cat)}" ${state.category === cat ? 'selected' : ''}>${escapeHtml(cat)} (${n})</option>`;
              })
              .join('')}
          </select>
        </div>
      </section>

      ${cardHtml}
    `;

    // Bind filters
    container.querySelectorAll('.chip[data-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextFilter = btn.dataset.filter;
        if (nextFilter !== 'custom') {
          state.customIds = null;
          state.customLabel = '';
        }
        state.filter = nextFilter;
        buildDeck({ resetStats: false });
        render(container);
      });
    });

    container.querySelector('#practice-category')?.addEventListener('change', (e) => {
      state.category = e.target.value;
      if (state.filter === 'custom') {
        state.filter = 'all';
        state.customIds = null;
      }
      buildDeck({ resetStats: false });
      render(container);
    });

    container.querySelector('#practice-reset-filter')?.addEventListener('click', () => {
      configure({ filter: 'all', category: 'all' });
      render(container);
    });

    container.querySelector('#practice-reshuffle')?.addEventListener('click', () => {
      state.deck = shuffleArray(state.deck);
      state.index = 0;
      prepareCurrent();
      render(container);
    });

    container.querySelectorAll('.option-btn[data-opt-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        answerAt(Number(btn.dataset.optIdx), container);
      });
    });

    container.querySelector('#practice-bookmark')?.addEventListener('click', () => {
      if (!q) return;
      toggleBookmark(ctx.progress, q.id);
      render(container);
    });

    container.querySelector('#practice-next')?.addEventListener('click', () => nextQuestion(container));
    container.querySelector('#practice-prev')?.addEventListener('click', () => prevQuestion(container));
  }

  return {
    configure,
    rebuildOnDataChange() {
      buildDeck({ resetStats: false });
    },
    ensureReady() {
      if (state.deck.length === 0) {
        buildDeck({ resetStats: false });
      }
    },
    render,
    handleKeyDown,
  };
}
