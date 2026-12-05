import {
  CategoryId,
  Language,
  LeaderboardEntry,
  LearnerProfile,
  MasteryMap,
  ThemeMode,
} from '../types';

const KEYS = {
  LANG: 'aps_language_v2',
  THEME: 'aps_theme_v2',
  SOUND: 'aps_sound_v2',
  PROFILE: 'aps_profile_v2',
  LEADERBOARD: 'aps_leaderboard_v2',
  MASTERY: 'aps_mastery_v2',
};

const DEFAULT_MASTERY: MasteryMap = {
  quran: { answered: 0, correct: 0 },
  seerah: { answered: 0, correct: 0 },
  history: { answered: 0, correct: 0 },
  science: { answered: 0, correct: 0 },
  ethics: { answered: 0, correct: 0 },
  heritage: { answered: 0, correct: 0 },
};

export function loadLanguage(): Language {
  try {
    const val = localStorage.getItem(KEYS.LANG);
    return val === 'en' ? 'en' : 'bn';
  } catch {
    return 'bn';
  }
}

export function saveLanguage(lang: Language) {
  try {
    localStorage.setItem(KEYS.LANG, lang);
  } catch {
    // ignore
  }
}

export function loadTheme(): ThemeMode {
  try {
    const val = localStorage.getItem(KEYS.THEME);
    if (val === 'dark' || val === 'light') return val;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'light';
  } catch {
    return 'light';
  }
}

export function saveTheme(theme: ThemeMode) {
  try {
    localStorage.setItem(KEYS.THEME, theme);
  } catch {
    // ignore
  }
}

export function loadSoundEnabled(): boolean {
  try {
    const val = localStorage.getItem(KEYS.SOUND);
    return val === null ? true : val === 'true';
  } catch {
    return true;
  }
}

export function saveSoundEnabled(enabled: boolean) {
  try {
    localStorage.setItem(KEYS.SOUND, String(enabled));
  } catch {
    // ignore
  }
}

export function loadProfile(): LearnerProfile {
  try {
    const raw = localStorage.getItem(KEYS.PROFILE);
    if (!raw) return { name: '', age: '', institution: '' };
    const parsed = JSON.parse(raw);
    return {
      name: typeof parsed.name === 'string' ? parsed.name : '',
      age: typeof parsed.age === 'string' ? parsed.age : '',
      institution: typeof parsed.institution === 'string' ? parsed.institution : '',
    };
  } catch {
    return { name: '', age: '', institution: '' };
  }
}

export function saveProfile(profile: LearnerProfile) {
  try {
    localStorage.setItem(KEYS.PROFILE, JSON.stringify(profile));
  } catch {
    // ignore
  }
}

export function loadLeaderboard(): LeaderboardEntry[] {
  try {
    const raw = localStorage.getItem(KEYS.LEADERBOARD);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLeaderboardEntry(entry: LeaderboardEntry): LeaderboardEntry[] {
  const existing = loadLeaderboard();
  const next = [entry, ...existing]
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return b.accuracy - a.accuracy;
    })
    .slice(0, 50);
  try {
    localStorage.setItem(KEYS.LEADERBOARD, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function clearLeaderboardStorage(): LeaderboardEntry[] {
  try {
    localStorage.removeItem(KEYS.LEADERBOARD);
  } catch {
    // ignore
  }
  return [];
}

export function loadMastery(): MasteryMap {
  try {
    const raw = localStorage.getItem(KEYS.MASTERY);
    if (!raw) return { ...DEFAULT_MASTERY };
    const parsed = JSON.parse(raw);
    const merged: MasteryMap = { ...DEFAULT_MASTERY };
    (Object.keys(DEFAULT_MASTERY) as CategoryId[]).forEach((cat) => {
      if (parsed[cat] && typeof parsed[cat].answered === 'number' && typeof parsed[cat].correct === 'number') {
        merged[cat] = { answered: parsed[cat].answered, correct: parsed[cat].correct };
      }
    });
    return merged;
  } catch {
    return { ...DEFAULT_MASTERY };
  }
}

export function recordMasteryUpdates(updates: { categoryId: CategoryId; isCorrect: boolean }[]): MasteryMap {
  const current = loadMastery();
  updates.forEach(({ categoryId, isCorrect }) => {
    const prev = current[categoryId] ?? { answered: 0, correct: 0 };
    current[categoryId] = {
      answered: prev.answered + 1,
      correct: prev.correct + (isCorrect ? 1 : 0),
    };
  });
  try {
    localStorage.setItem(KEYS.MASTERY, JSON.stringify(current));
  } catch {
    // ignore
  }
  return current;
}

export function clearMasteryStorage(): MasteryMap {
  try {
    localStorage.removeItem(KEYS.MASTERY);
  } catch {
    // ignore
  }
  return { ...DEFAULT_MASTERY };
}
