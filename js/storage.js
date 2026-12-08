/**
 * Persistent state in localStorage – all keys strictly prefixed with `psd_test_`.
 */

export const STORAGE_KEYS = {
  PROGRESS: 'psd_test_progress_v1',
  SETTINGS: 'psd_test_settings_v1',
  EXAM_HISTORY: 'psd_test_exam_history_v1',
};

const DEFAULT_SETTINGS = {
  theme: 'dark',
  showArchived: false,
  shuffleQuestions: true,
  shuffleOptions: true,
};

function createEmptyProgress() {
  return {
    version: 1,
    streak: 0,
    bestStreak: 0,
    totalAnswered: 0,
    totalCorrect: 0,
    questions: {}, // { [id]: { correct: number, wrong: number, lastCorrect: boolean, bookmarked: boolean, updatedAt: number } }
  };
}

export function loadSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      theme: parsed.theme === 'light' ? 'light' : 'dark',
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings) {
  try {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  } catch {
    // Ignore quota errors
  }
}

export function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PROGRESS);
    if (!raw) return createEmptyProgress();
    const parsed = JSON.parse(raw);
    return {
      ...createEmptyProgress(),
      ...parsed,
      questions: parsed && typeof parsed.questions === 'object' && parsed.questions !== null ? parsed.questions : {},
    };
  } catch {
    return createEmptyProgress();
  }
}

export function saveProgress(progress) {
  try {
    localStorage.setItem(STORAGE_KEYS.PROGRESS, JSON.stringify(progress));
  } catch {
    // Ignore quota errors
  }
}

export function getQuestionRecord(progress, qid) {
  return (
    progress.questions[qid] || {
      correct: 0,
      wrong: 0,
      lastCorrect: null,
      bookmarked: false,
      updatedAt: 0,
    }
  );
}

export function recordAnswer(progress, qid, isCorrect) {
  const prev = getQuestionRecord(progress, qid);
  const next = {
    ...prev,
    correct: prev.correct + (isCorrect ? 1 : 0),
    wrong: prev.wrong + (isCorrect ? 0 : 1),
    lastCorrect: Boolean(isCorrect),
    updatedAt: Date.now(),
  };
  progress.questions[qid] = next;
  progress.totalAnswered = (progress.totalAnswered || 0) + 1;
  if (isCorrect) {
    progress.totalCorrect = (progress.totalCorrect || 0) + 1;
    progress.streak = (progress.streak || 0) + 1;
    progress.bestStreak = Math.max(progress.bestStreak || 0, progress.streak);
  } else {
    progress.streak = 0;
  }
  saveProgress(progress);
  return next;
}

export function toggleBookmark(progress, qid) {
  const prev = getQuestionRecord(progress, qid);
  const next = {
    ...prev,
    bookmarked: !prev.bookmarked,
    updatedAt: prev.updatedAt || Date.now(),
  };
  progress.questions[qid] = next;
  saveProgress(progress);
  return next.bookmarked;
}

export function loadExamHistory() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.EXAM_HISTORY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveExamResult(entry) {
  try {
    const list = loadExamHistory();
    list.unshift(entry);
    localStorage.setItem(STORAGE_KEYS.EXAM_HISTORY, JSON.stringify(list.slice(0, 15)));
  } catch {
    // Ignore quota errors
  }
}

export function resetAllProgress() {
  const fresh = createEmptyProgress();
  saveProgress(fresh);
  try {
    localStorage.removeItem(STORAGE_KEYS.EXAM_HISTORY);
  } catch {
    // Ignore
  }
  return fresh;
}

export function exportBackupPayload(progress, settings) {
  return {
    app: 'psd_test',
    exportedAt: new Date().toISOString(),
    progress,
    settings,
    examHistory: loadExamHistory(),
  };
}

export function importBackupPayload(jsonText) {
  const parsed = JSON.parse(jsonText);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Neplatný JSON soubor.');
  }

  // Accept either full backup wrapper or raw progress object
  const incomingProgress = parsed.progress && typeof parsed.progress === 'object' ? parsed.progress : parsed;
  if (!incomingProgress.questions || typeof incomingProgress.questions !== 'object') {
    throw new Error('Soubor neobsahuje platná data progresu.');
  }

  const sanitizedProgress = {
    ...createEmptyProgress(),
    streak: Number(incomingProgress.streak) || 0,
    bestStreak: Number(incomingProgress.bestStreak) || 0,
    totalAnswered: Number(incomingProgress.totalAnswered) || 0,
    totalCorrect: Number(incomingProgress.totalCorrect) || 0,
    questions: incomingProgress.questions,
  };
  saveProgress(sanitizedProgress);

  let nextSettings = null;
  if (parsed.settings && typeof parsed.settings === 'object') {
    nextSettings = { ...DEFAULT_SETTINGS, ...parsed.settings };
    saveSettings(nextSettings);
  }

  if (Array.isArray(parsed.examHistory)) {
    try {
      localStorage.setItem(STORAGE_KEYS.EXAM_HISTORY, JSON.stringify(parsed.examHistory.slice(0, 15)));
    } catch {
      // Ignore
    }
  }

  return { progress: sanitizedProgress, settings: nextSettings };
}

/**
 * Compute aggregate stats across the currently visible questions.
 */
export function computeStats(visibleQuestions, progress, categories) {
  let attempted = 0;
  let mastered = 0;
  let wrongActive = 0;
  let bookmarked = 0;
  let attemptsSum = 0;
  let correctSum = 0;

  const byCategory = {};
  for (const cat of categories) {
    byCategory[cat] = {
      name: cat,
      total: 0,
      attempted: 0,
      mastered: 0,
      wrong: 0,
      attemptsSum: 0,
      correctSum: 0,
    };
  }

  for (const q of visibleQuestions) {
    const rec = progress.questions[q.id];
    const c = byCategory[q.category] || (byCategory[q.category] = {
      name: q.category,
      total: 0,
      attempted: 0,
      mastered: 0,
      wrong: 0,
      attemptsSum: 0,
      correctSum: 0,
    });
    c.total += 1;

    if (rec) {
      if (rec.bookmarked) bookmarked += 1;
      const tries = (rec.correct || 0) + (rec.wrong || 0);
      if (tries > 0) {
        attempted += 1;
        c.attempted += 1;
        attemptsSum += tries;
        correctSum += rec.correct || 0;
        c.attemptsSum += tries;
        c.correctSum += rec.correct || 0;
        if (rec.lastCorrect === true) {
          mastered += 1;
          c.mastered += 1;
        } else if (rec.lastCorrect === false) {
          wrongActive += 1;
          c.wrong += 1;
        }
      }
    }
  }

  const total = visibleQuestions.length;
  const masteryPct = total > 0 ? Math.round((mastered / total) * 100) : 0;
  const accuracyPct = attemptsSum > 0 ? Math.round((correctSum / attemptsSum) * 100) : 0;

  return {
    total,
    attempted,
    unseen: total - attempted,
    mastered,
    wrongActive,
    bookmarked,
    masteryPct,
    accuracyPct,
    streak: progress.streak || 0,
    bestStreak: progress.bestStreak || 0,
    byCategory: categories.map((cat) => byCategory[cat]).filter(Boolean),
  };
}
