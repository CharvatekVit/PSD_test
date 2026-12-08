import { NETWORK_ITEMS, SWITCH_ITEMS, renderSwitchSvg, renderTnSvg } from '../svg-diagrams.js';
import { escapeHtml, shuffleArray } from '../utils.js';

export function createSchematicsController() {
  const state = {
    subtab: 'reference', // 'reference' | 'quiz'
    quizScope: 'all', // 'all' | 'switches' | 'networks'
    quizCurrent: null, // { type: 'switch'|'network', item, options: [{id, label, isCorrect}], pickedIdx: number|null }
    score: 0,
    total: 0,
    streak: 0,
  };

  function buildQuizItem() {
    const switchPool = SWITCH_ITEMS.map((item) => ({
      type: 'switch',
      item,
      label: `Řazení ${item.code} – ${item.name}`,
    }));
    const netPool = NETWORK_ITEMS.map((item) => ({
      type: 'network',
      item,
      label: `${item.code} – ${item.name.replace(/^Síť [A-Z-]+\s*\(/, '').replace(/\)$/, '')}`,
    }));

    const pool =
      state.quizScope === 'switches'
        ? switchPool
        : state.quizScope === 'networks'
          ? netPool
          : [...switchPool, ...netPool];

    // Avoid repeating same item immediately if pool > 1
    let candidates = pool;
    if (state.quizCurrent && pool.length > 1) {
      candidates = pool.filter((x) => x.item.id !== state.quizCurrent.item.id);
    }
    const target = candidates[Math.floor(Math.random() * candidates.length)];

    // Distractors come from same type so choices are realistic!
    const sameTypePool = target.type === 'switch' ? switchPool : netPool;
    const distractors = shuffleArray(sameTypePool.filter((x) => x.item.id !== target.item.id)).slice(
      0,
      target.type === 'switch' ? 3 : 2
    );

    const options = shuffleArray([target, ...distractors]).map((entry) => ({
      id: entry.item.id,
      label: entry.label,
      isCorrect: entry.item.id === target.item.id,
    }));

    state.quizCurrent = {
      type: target.type,
      item: target.item,
      options,
      pickedIdx: null,
    };
  }

  function renderReference() {
    return `
      <div class="section-heading" style="margin-top:4px;">
        <span>Řazení spínačů a přepínačů (ČSN EN 60617)</span>
        <span class="badge badge-num">7 značek</span>
      </div>

      <section class="switches-grid">
        ${SWITCH_ITEMS.map(
          (sw) => `
          <article class="schematic-card">
            <div class="schematic-canvas">
              ${renderSwitchSvg(sw.id, { ariaLabel: `${sw.code} ${sw.name}` })}
            </div>
            <div>
              <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;">
                <span class="badge badge-category mono">${escapeHtml(sw.code)}</span>
                <strong style="font-size:0.95rem;">${escapeHtml(sw.name)}</strong>
              </div>
              <p style="margin:0 0 6px;font-size:0.86rem;color:var(--text-secondary);">${escapeHtml(sw.usage)}</p>
              <p style="margin:0;font-size:0.8rem;color:var(--accent);font-weight:600;">Pomůcka: ${escapeHtml(sw.mnemonic)}</p>
            </div>
          </article>
        `
        ).join('')}
      </section>

      <div class="section-heading">
        <span>Rozvodné sítě TN (barevné značení vodičů)</span>
        <span class="badge badge-num">TN-C / TN-S / TN-C-S</span>
      </div>

      <div class="legend-row">
        <span class="legend-swatch"><span class="swatch-line swatch-l"></span> L1, L2, L3 (fázové)</span>
        <span class="legend-swatch"><span class="swatch-line swatch-n"></span> N (střední – světle modrá)</span>
        <span class="legend-swatch"><span class="swatch-line swatch-pe"></span> PE (ochranný – zeleno-žlutá)</span>
        <span class="legend-swatch"><span class="swatch-line swatch-pen"></span> PEN (zeleno-žlutá + modré konce)</span>
      </div>

      <section class="tn-grid">
        ${NETWORK_ITEMS.map(
          (net) => `
          <article class="schematic-card">
            <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;">
              <div style="display:flex;align-items:center;gap:8px;">
                <span class="badge badge-category mono">${escapeHtml(net.code)}</span>
                <strong>${escapeHtml(net.name)}</strong>
              </div>
            </div>
            <div class="tn-canvas">
              ${renderTnSvg(net.id, { blind: false })}
            </div>
            <p style="margin:0;font-size:0.88rem;color:var(--text-secondary);">${escapeHtml(net.usage)}</p>
            <div class="callout callout-note" style="padding:10px 12px;font-size:0.85rem;">
              ${escapeHtml(net.warning)}
            </div>
          </article>
        `
        ).join('')}
      </section>
    `;
  }

  function renderQuiz() {
    if (!state.quizCurrent) buildQuizItem();
    const q = state.quizCurrent;
    const isAnswered = q.pickedIdx !== null;

    const svgHtml =
      q.type === 'switch'
        ? renderSwitchSvg(q.item.id, { ariaLabel: 'Hádanka schématické značky spínače' })
        : renderTnSvg(q.item.id, { blind: true });

    const promptText =
      q.type === 'switch'
        ? 'Jaké řazení spínače představuje tato schématická značka dle ČSN?'
        : 'O jakou rozvodnou síť TN se jedná na tomto schématu?';

    return `
      <div class="practice-controls">
        <div class="chip-row">
          <button type="button" class="chip ${state.quizScope === 'all' ? 'is-active' : ''}" data-scope="all">Vše (spínače + sítě)</button>
          <button type="button" class="chip ${state.quizScope === 'switches' ? 'is-active' : ''}" data-scope="switches">Jen vypínače (7)</button>
          <button type="button" class="chip ${state.quizScope === 'networks' ? 'is-active' : ''}" data-scope="networks">Jen sítě TN (3)</button>
        </div>
      </div>

      <div class="session-bar">
        <span>
          Skóre: <strong class="mono">${state.score} / ${state.total}</strong>
          ${state.total > 0 ? ` (${Math.round((state.score / state.total) * 100)} %)` : ''}
        </span>
        <span>Série: <strong class="mono">${state.streak}</strong></span>
      </div>

      <article class="card question-card">
        <h2 class="question-text">${promptText}</h2>

        <div class="symbol-quiz-canvas">
          ${svgHtml}
        </div>

        <div class="options-list">
          ${q.options
            .map((opt, idx) => {
              let cls = 'option-btn';
              let statusTxt = '';
              if (isAnswered) {
                if (opt.isCorrect) {
                  cls += ' is-correct';
                  statusTxt = '✓ Správně';
                } else if (idx === q.pickedIdx) {
                  cls += ' is-wrong';
                  statusTxt = '✕ Chyba';
                } else {
                  cls += ' is-dimmed';
                }
              }
              return `
                <button type="button" class="${cls}" data-quiz-opt="${idx}" ${isAnswered ? 'disabled' : ''}>
                  <span class="option-key">${idx + 1}</span>
                  <span class="option-label">${escapeHtml(opt.label)}</span>
                  ${statusTxt ? `<span class="option-status">${statusTxt}</span>` : ''}
                </button>
              `;
            })
            .join('')}
        </div>

        ${
          isAnswered
            ? `
          <div class="callout callout-note">
            <span class="callout-title">${escapeHtml(q.item.code)} – ${escapeHtml(q.item.name)}</span>
            ${escapeHtml(q.item.usage)}
            ${q.item.mnemonic ? `<br><strong>Pomůcka:</strong> ${escapeHtml(q.item.mnemonic)}` : ''}
          </div>
        `
            : ''
        }

        <div class="question-footer">
          <button type="button" class="btn ${isAnswered ? 'btn-primary' : 'btn-secondary'}" id="symbol-quiz-next">
            ${isAnswered ? 'Další značka →' : 'Přeskočit →'}
          </button>
        </div>
      </article>
    `;
  }

  function render(container) {
    container.innerHTML = `
      <div class="view-header">
        <div>
          <h1 class="view-title">Vypínače &amp; Sítě (SVG)</h1>
          <p class="view-subtitle">Vizuální tahák schématických značek podle ČSN a interaktivní mini-kvíz</p>
        </div>
      </div>

      <div class="subtabs" role="tablist">
        <button type="button" role="tab" class="subtab-btn ${state.subtab === 'reference' ? 'is-active' : ''}" data-subtab="reference">
          Vizuální tahák
        </button>
        <button type="button" role="tab" class="subtab-btn ${state.subtab === 'quiz' ? 'is-active' : ''}" data-subtab="quiz">
          Mini-kvíz „Poznej značku“
        </button>
      </div>

      ${state.subtab === 'reference' ? renderReference() : renderQuiz()}
    `;

    container.querySelectorAll('[data-subtab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.subtab = btn.dataset.subtab;
        if (state.subtab === 'quiz' && !state.quizCurrent) buildQuizItem();
        render(container);
      });
    });

    container.querySelectorAll('[data-scope]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.quizScope = btn.dataset.scope;
        state.quizCurrent = null;
        buildQuizItem();
        render(container);
      });
    });

    container.querySelectorAll('[data-quiz-opt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!state.quizCurrent || state.quizCurrent.pickedIdx !== null) return;
        const idx = Number(btn.dataset.quizOpt);
        state.quizCurrent.pickedIdx = idx;
        state.total += 1;
        if (state.quizCurrent.options[idx].isCorrect) {
          state.score += 1;
          state.streak += 1;
        } else {
          state.streak = 0;
        }
        render(container);
      });
    });

    container.querySelector('#symbol-quiz-next')?.addEventListener('click', () => {
      buildQuizItem();
      render(container);
    });
  }

  function handleKeyDown(e, container) {
    if (state.subtab !== 'quiz' || !state.quizCurrent) return;
    if (e.target && ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;

    if (/^[1-4]$/.test(e.key) && state.quizCurrent.pickedIdx === null) {
      const idx = Number(e.key) - 1;
      if (idx < state.quizCurrent.options.length) {
        e.preventDefault();
        state.quizCurrent.pickedIdx = idx;
        state.total += 1;
        if (state.quizCurrent.options[idx].isCorrect) {
          state.score += 1;
          state.streak += 1;
        } else {
          state.streak = 0;
        }
        render(container);
      }
      return;
    }

    if ((e.key === 'Enter' || e.key === ' ') && state.quizCurrent.pickedIdx !== null) {
      e.preventDefault();
      buildQuizItem();
      render(container);
    }
  }

  return { render, handleKeyDown };
}
