import { recordAnswer, saveExamResult, toggleBookmark, getQuestionRecord } from '../storage.js';
import { renderSwitchSvg } from '../svg-diagrams.js';
import { escapeHtml, formatQuestionNumber, formatTimer, prepareOptions, shuffleArray } from '../utils.js';

export function createExamController(ctx) {
  const state = {
    phase: 'setup', // 'setup' | 'running' | 'results'
    config: {
      count: 25,
      minutes: 20,
      threshold: 50,
    },
    items: [], // [{ question, options, selectedIdx }]
    currentIdx: 0,
    secondsLeft: 0,
    startedAt: 0,
    elapsedSeconds: 0,
    timerId: null,
    lastResult: null,
    showAllReview: false,
  };

  function stopTimer() {
    if (state.timerId !== null) {
      clearInterval(state.timerId);
      state.timerId = null;
    }
  }

  function startExam(container) {
    stopTimer();
    const pool = shuffleArray(ctx.visibleQuestions);
    const count = Math.min(state.config.count, pool.length);
    const chosen = pool.slice(0, count);

    state.items = chosen.map((q) => ({
      question: q,
      options: prepareOptions(q, true),
      selectedIdx: null,
    }));
    state.currentIdx = 0;
    state.secondsLeft = state.config.minutes * 60;
    state.startedAt = Date.now();
    state.elapsedSeconds = 0;
    state.lastResult = null;
    state.showAllReview = false;
    state.phase = 'running';

    state.timerId = setInterval(() => {
      state.secondsLeft -= 1;
      const timerEl = document.getElementById('exam-timer-pill');
      if (timerEl) {
        timerEl.textContent = formatTimer(state.secondsLeft);
        timerEl.classList.toggle('is-warn', state.secondsLeft <= 300 && state.secondsLeft > 60);
        timerEl.classList.toggle('is-danger', state.secondsLeft <= 60);
      }
      if (state.secondsLeft <= 0) {
        finishExam(container, true);
      }
    }, 1000);

    render(container);
  }

  function finishExam(container, timedOut = false) {
    stopTimer();
    state.elapsedSeconds = Math.max(1, Math.round((Date.now() - state.startedAt) / 1000));

    let correct = 0;
    const wrongIds = [];

    for (const item of state.items) {
      const picked = item.selectedIdx !== null ? item.options[item.selectedIdx] : null;
      const isRight = Boolean(picked && picked.isCorrect);
      if (isRight) {
        correct += 1;
      } else {
        wrongIds.push(item.question.id);
      }
      recordAnswer(ctx.progress, item.question.id, isRight);
    }

    const total = state.items.length;
    const scorePct = total > 0 ? Math.round((correct / total) * 100) : 0;
    const passed = scorePct >= state.config.threshold;

    state.lastResult = {
      correct,
      total,
      scorePct,
      passed,
      timedOut,
      threshold: state.config.threshold,
      wrongIds,
      elapsedSeconds: state.elapsedSeconds,
      finishedAt: Date.now(),
    };

    saveExamResult({
      correct,
      total,
      scorePct,
      passed,
      threshold: state.config.threshold,
      finishedAt: state.lastResult.finishedAt,
    });

    state.phase = 'results';
    render(container);
  }

  function renderSetup(container) {
    const maxAvail = ctx.visibleQuestions.length;
    container.innerHTML = `
      <div class="view-header">
        <div>
          <h1 class="view-title">Zkouškový test</h1>
          <p class="view-subtitle">Simulace ostré zkoušky bez okamžité nápovědy s časomírou a rozborem chyb</p>
        </div>
      </div>

      <section class="card exam-setup-grid">
        <div class="config-group">
          <span class="config-label">Počet otázek</span>
          <div class="segmented">
            ${[15, 25, 40]
              .map(
                (n) => `
              <button type="button" class="seg-btn ${state.config.count === n ? 'is-active' : ''}" data-count="${n}">
                ${Math.min(n, maxAvail)} otázek
              </button>
            `
              )
              .join('')}
          </div>
        </div>

        <div class="config-group">
          <span class="config-label">Časový limit</span>
          <div class="segmented">
            ${[20, 30]
              .map(
                (m) => `
              <button type="button" class="seg-btn ${state.config.minutes === m ? 'is-active' : ''}" data-minutes="${m}">
                ${m} minut
              </button>
            `
              )
              .join('')}
          </div>
        </div>

        <div class="config-group">
          <span class="config-label">Hranice úspěšnosti</span>
          <div class="segmented">
            ${[50, 60]
              .map(
                (t) => `
              <button type="button" class="seg-btn ${state.config.threshold === t ? 'is-active' : ''}" data-threshold="${t}">
                ${t} %
              </button>
            `
              )
              .join('')}
          </div>
        </div>

        <div style="padding-top:6px;">
          <button type="button" class="btn btn-primary btn-lg" id="exam-start-btn" style="width:100%;">
            Spustit zkoušku (${Math.min(state.config.count, maxAvail)} otázek · ${state.config.minutes} min)
          </button>
        </div>
      </section>
    `;

    container.querySelectorAll('[data-count]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.config.count = Number(btn.dataset.count);
        render(container);
      });
    });
    container.querySelectorAll('[data-minutes]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.config.minutes = Number(btn.dataset.minutes);
        render(container);
      });
    });
    container.querySelectorAll('[data-threshold]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.config.threshold = Number(btn.dataset.threshold);
        render(container);
      });
    });
    container.querySelector('#exam-start-btn')?.addEventListener('click', () => startExam(container));
  }

  function renderRunning(container) {
    const item = state.items[state.currentIdx];
    const q = item.question;
    const answeredCount = state.items.filter((x) => x.selectedIdx !== null).length;
    const rec = getQuestionRecord(ctx.progress, q.id);

    const timerClass =
      state.secondsLeft <= 60 ? 'is-danger' : state.secondsLeft <= 300 ? 'is-warn' : '';

    const diagramHtml =
      q.diagram === 'switch-3' || q.originalNumber === 150
        ? `
        <div class="question-diagram-box">
          ${renderSwitchSvg('switch-3', { ariaLabel: 'Schématická značka spínače k otázce 150' })}
          <span class="question-diagram-caption">Schématická značka dle ČSN</span>
        </div>
      `
        : '';

    container.innerHTML = `
      <div class="exam-hud">
        <div>
          <strong class="mono">Otázka ${state.currentIdx + 1} / ${state.items.length}</strong>
          <span style="color:var(--text-secondary);font-size:0.84rem;margin-left:8px;">Zodpovězeno ${answeredCount}/${state.items.length}</span>
        </div>
        <div style="display:flex;align-items:center;gap:8px;">
          <span class="timer-pill ${timerClass}" id="exam-timer-pill" aria-live="off">${formatTimer(state.secondsLeft)}</span>
          <button type="button" class="btn btn-danger btn-sm" id="exam-submit-early">Odevzdat</button>
        </div>
      </div>

      <article class="card question-card">
        <div class="question-meta">
          <div class="question-badges">
            <span class="badge badge-num">${escapeHtml(formatQuestionNumber(q))}</span>
            <span class="badge badge-category">${escapeHtml(q.category)}</span>
          </div>
          <button type="button" class="bookmark-btn ${rec.bookmarked ? 'is-active' : ''}" id="exam-bookmark">
            <span>${rec.bookmarked ? '★' : '☆'}</span>
            <span>Záložka</span>
          </button>
        </div>

        <h2 class="question-text">${escapeHtml(q.question)}</h2>

        ${diagramHtml}

        <div class="options-list">
          ${item.options
            .map(
              (opt, idx) => `
            <button type="button" class="option-btn ${item.selectedIdx === idx ? 'is-selected' : ''}" data-opt-idx="${idx}">
              <span class="option-key">${idx + 1}</span>
              <span class="option-label">${escapeHtml(opt.text)}</span>
            </button>
          `
            )
            .join('')}
        </div>

        <div class="question-footer">
          <div style="display:flex;gap:8px;width:100%;justify-content:space-between;">
            <button type="button" class="btn btn-secondary" id="exam-prev" ${state.currentIdx === 0 ? 'disabled' : ''}>← Zpět</button>
            ${
              state.currentIdx === state.items.length - 1
                ? `<button type="button" class="btn btn-primary" id="exam-finish-btn">Vyhodnotit test ✓</button>`
                : `<button type="button" class="btn btn-primary" id="exam-next">Další →</button>`
            }
          </div>
        </div>

        <div class="exam-q-strip" aria-label="Přehled otázek testu">
          ${state.items
            .map(
              (it, idx) => `
            <button
              type="button"
              class="q-dot ${idx === state.currentIdx ? 'is-current' : it.selectedIdx !== null ? 'is-answered' : ''}"
              data-jump="${idx}"
              aria-label="Přejít na otázku ${idx + 1}"
            >${idx + 1}</button>
          `
            )
            .join('')}
        </div>
      </article>
    `;

    container.querySelectorAll('.option-btn[data-opt-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        item.selectedIdx = Number(btn.dataset.optIdx);
        render(container);
      });
    });

    container.querySelector('#exam-bookmark')?.addEventListener('click', () => {
      toggleBookmark(ctx.progress, q.id);
      render(container);
    });

    container.querySelector('#exam-prev')?.addEventListener('click', () => {
      if (state.currentIdx > 0) {
        state.currentIdx -= 1;
        render(container);
      }
    });

    container.querySelector('#exam-next')?.addEventListener('click', () => {
      if (state.currentIdx < state.items.length - 1) {
        state.currentIdx += 1;
        render(container);
      }
    });

    container.querySelectorAll('.q-dot[data-jump]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.currentIdx = Number(btn.dataset.jump);
        render(container);
      });
    });

    const confirmFinish = () => {
      const unanswered = state.items.filter((x) => x.selectedIdx === null).length;
      if (unanswered > 0) {
        const ok = window.confirm(
          `Máš ještě ${unanswered} nezodpovězených otázek. Opravdu chceš test odevzdat a vyhodnotit?`
        );
        if (!ok) return;
      }
      finishExam(container, false);
    };

    container.querySelector('#exam-submit-early')?.addEventListener('click', confirmFinish);
    container.querySelector('#exam-finish-btn')?.addEventListener('click', confirmFinish);
  }

  function renderResults(container) {
    const res = state.lastResult;
    const wrongItems = state.items.filter(
      (it) => it.selectedIdx === null || !it.options[it.selectedIdx].isCorrect
    );
    const itemsToDisplay = state.showAllReview ? state.items : wrongItems;

    container.innerHTML = `
      <div class="view-header">
        <div>
          <h1 class="view-title">Výsledek zkoušky</h1>
          <p class="view-subtitle">${res.timedOut ? 'Časový limit vypršel – test byl automaticky vyhodnocen.' : 'Přehled výsledků a rozbor chyb'}</p>
        </div>
      </div>

      <section class="result-banner ${res.passed ? 'is-pass' : 'is-fail'}">
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:14px;">
          <div>
            <span class="badge ${res.passed ? 'badge-correct' : 'badge-wrong'}" style="margin-bottom:8px;">
              ${res.passed ? 'PROSPĚL / ÚSPĚCH' : 'NEPROSPĚL / NEÚSPĚCH'} (hranice ${res.threshold} %)
            </span>
            <div class="result-score-big">${res.scorePct} %</div>
            <p style="margin:6px 0 0;color:var(--text-secondary);">
              Správně <strong class="mono">${res.correct} / ${res.total}</strong> · čas <strong class="mono">${formatTimer(res.elapsedSeconds)}</strong>
            </p>
          </div>

          <div style="display:flex;flex-wrap:wrap;gap:10px;">
            ${
              res.wrongIds.length > 0
                ? `<button type="button" class="btn btn-primary" id="exam-practice-wrong">Procvičit jen chyby z tohoto testu (${res.wrongIds.length})</button>`
                : ''
            }
            <button type="button" class="btn btn-secondary" id="exam-new-btn">Nový zkouškový test</button>
          </div>
        </div>
      </section>

      <div class="section-heading">
        <span>${state.showAllReview ? `Všechny otázky (${state.items.length})` : `Rozbor chyb (${wrongItems.length})`}</span>
        <button type="button" class="btn btn-ghost btn-sm" id="exam-toggle-review">
          ${state.showAllReview ? `Zobrazit jen chyby (${wrongItems.length})` : `Zobrazit všech ${state.items.length} otázek`}
        </button>
      </div>

      ${
        itemsToDisplay.length === 0
          ? `<div class="card empty-state"><h3>Bez jediné chyby!</h3><p>Všechny otázky v tomto testu byly zodpovězeny správně.</p></div>`
          : `
        <div class="review-list">
          ${itemsToDisplay
            .map((it) => {
              const q = it.question;
              const picked = it.selectedIdx !== null ? it.options[it.selectedIdx] : null;
              const rightOpt = it.options.find((o) => o.isCorrect);
              const isRight = Boolean(picked && picked.isCorrect);

              return `
                <article class="review-item">
                  <div class="question-badges">
                    <span class="badge ${isRight ? 'badge-correct' : 'badge-wrong'}">${isRight ? '✓ Správně' : '✕ Chyba'}</span>
                    <span class="badge badge-num">${escapeHtml(formatQuestionNumber(q))}</span>
                    <span class="badge badge-category">${escapeHtml(q.category)}</span>
                    ${q.fixed ? '<span class="badge badge-fixed">Opraveno oproti původnímu testu</span>' : ''}
                    ${q.warning ? '<span class="badge badge-warning">Sporný klíč</span>' : ''}
                  </div>
                  <p class="cheat-q">${escapeHtml(q.question)}</p>
                  <div class="review-answers">
                    ${
                      !isRight
                        ? `<div class="review-ans-wrong">Tvoje odpověď: ${picked ? escapeHtml(picked.text) : 'Nezodpovězeno'}</div>`
                        : ''
                    }
                    <div class="review-ans-correct">Správná odpověď: ${escapeHtml(rightOpt.text)}</div>
                  </div>
                  ${
                    q.note
                      ? `<div class="callout ${q.fixed ? 'callout-fixed' : 'callout-note'}">${escapeHtml(q.note)}</div>`
                      : ''
                  }
                  ${
                    q.warning
                      ? `<div class="callout callout-warning">${escapeHtml(q.warning)}</div>`
                      : ''
                  }
                </article>
              `;
            })
            .join('')}
        </div>
      `
      }
    `;

    container.querySelector('#exam-practice-wrong')?.addEventListener('click', () => {
      ctx.startPractice({
        filter: 'custom',
        category: 'all',
        customIds: res.wrongIds,
        customLabel: 'Chyby ze zkoušky',
      });
    });

    container.querySelector('#exam-new-btn')?.addEventListener('click', () => {
      state.phase = 'setup';
      render(container);
    });

    container.querySelector('#exam-toggle-review')?.addEventListener('click', () => {
      state.showAllReview = !state.showAllReview;
      render(container);
    });
  }

  function handleKeyDown(e, container) {
    if (state.phase !== 'running') return;
    if (e.target && ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;
    const item = state.items[state.currentIdx];
    if (!item) return;

    if (/^[1-9]$/.test(e.key)) {
      const idx = Number(e.key) - 1;
      if (idx < item.options.length) {
        e.preventDefault();
        item.selectedIdx = idx;
        render(container);
      }
      return;
    }

    if (e.key === 'Enter' && state.currentIdx < state.items.length - 1) {
      e.preventDefault();
      state.currentIdx += 1;
      render(container);
    }
  }

  function render(container) {
    if (state.phase === 'running') {
      renderRunning(container);
    } else if (state.phase === 'results') {
      renderResults(container);
    } else {
      renderSetup(container);
    }
  }

  return {
    render,
    handleKeyDown,
    cleanup: stopTimer,
  };
}
