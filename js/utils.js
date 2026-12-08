/**
 * Utility helpers for PSD Test app.
 */

export function normalizeText(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Highlight matches of query inside text (case- and diacritics-insensitive).
 */
export function highlightText(text, query) {
  const source = String(text ?? '');
  const normQuery = normalizeText(query);
  if (!normQuery) return escapeHtml(source);

  // Build mapping from normalized char index back to original string index
  const chars = Array.from(source);
  const normChars = [];
  const origIndices = [];

  for (let i = 0; i < chars.length; i++) {
    const base = chars[i].normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    for (let j = 0; j < base.length; j++) {
      normChars.push(base[j]);
      origIndices.push(i);
    }
  }

  const normFull = normChars.join('');
  const ranges = [];
  let pos = 0;

  while (pos < normFull.length) {
    const found = normFull.indexOf(normQuery, pos);
    if (found === -1) break;
    const startOrig = origIndices[found];
    const endOrig = origIndices[found + normQuery.length - 1] + 1;
    ranges.push([startOrig, endOrig]);
    pos = found + normQuery.length;
  }

  if (ranges.length === 0) return escapeHtml(source);

  let out = '';
  let cursor = 0;
  for (const [start, end] of ranges) {
    if (start > cursor) {
      out += escapeHtml(chars.slice(cursor, start).join(''));
    }
    out += `<mark>${escapeHtml(chars.slice(start, end).join(''))}</mark>`;
    cursor = end;
  }
  if (cursor < chars.length) {
    out += escapeHtml(chars.slice(cursor).join(''));
  }
  return out;
}

/**
 * Fisher-Yates shuffle returning a new array.
 */
export function shuffleArray(items) {
  const arr = items.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Return option order array [{ text, originalIndex, isCorrect }].
 */
export function prepareOptions(question, shouldShuffle) {
  const wrapped = question.options.map((text, idx) => ({
    text,
    originalIndex: idx,
    isCorrect: idx === question.correctIndex,
  }));
  return shouldShuffle ? shuffleArray(wrapped) : wrapped;
}

export function formatQuestionNumber(q) {
  if (q.originalNumber != null) {
    if (q.id.endsWith('_2')) return `#${q.originalNumber} (2)`;
    return `#${q.originalNumber}`;
  }
  if (q.id === 'q_lemp') return '#LEMP';
  if (q.id === 'q_semp') return '#SEMP';
  if (q.id === 'q_cat6') return '#Cat6';
  return `#${q.id}`;
}

export function formatTimer(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function showToast(message) {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 0.2s ease';
    setTimeout(() => el.remove(), 220);
  }, 2600);
}
