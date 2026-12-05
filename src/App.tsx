import { useEffect, useState } from 'react';
import {
  AnsweredRecord,
  AppView,
  CategoryId,
  CategoryMeta,
  HeroSlide,
  Language,
  LeaderboardEntry,
  LearnerProfile,
  MasteryMap,
  QuizConfig,
  QuizQuestion,
  SiteSettings,
  ThemeMode,
} from './types';
import { QUESTIONS as DEFAULT_QUESTIONS } from './data/questions';
import { CATEGORIES as DEFAULT_CATEGORIES, UI_TEXT } from './data/translations';
import { DEFAULT_SITE_SETTINGS, DEFAULT_SLIDES } from './data/defaults';
import {
  clearMasteryStorage,
  loadLeaderboard,
  loadMastery,
  loadProfile,
  loadSoundEnabled,
  loadTheme,
  recordMasteryUpdates,
  saveLeaderboardEntry,
  saveProfile,
  saveSoundEnabled,
  saveTheme,
} from './utils/storage';
import {
  submitLeaderboardEntryToDb,
  subscribeCategories,
  subscribeLeaderboard,
  subscribeQuestions,
  subscribeSiteSettings,
  subscribeSlides,
} from './services/firestoreService';
import { playCompletionFanfare } from './utils/sound';
import { Header } from './components/Header';
import { PreferencesBar } from './components/PreferencesBar';
import { HomeSetup } from './components/HomeSetup';
import { QuizStage } from './components/QuizStage';
import { QuizSummary } from './components/QuizSummary';
import { StudyLibrary } from './components/StudyLibrary';
import { LeaderboardView } from './components/LeaderboardView';
import { AboutView } from './components/AboutView';
import { AdminPanel } from './components/AdminPanel';

function shuffleQuestions(list: QuizQuestion[]): QuizQuestion[] {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function isSafeExternalUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export default function App() {
  const language: Language = 'bn';
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => loadSoundEnabled());
  const [profile, setProfile] = useState<LearnerProfile>(() => loadProfile());
  const [mastery, setMastery] = useState<MasteryMap>(() => loadMastery());

  // Firestore-backed live state with graceful local defaults
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [hasDbSettings, setHasDbSettings] = useState(false);
  const [slides, setSlides] = useState<HeroSlide[]>(DEFAULT_SLIDES);
  const [categories, setCategories] = useState<CategoryMeta[]>(() =>
    DEFAULT_CATEGORIES.map((c, idx) => ({ ...c, order: idx + 1, active: true }))
  );
  const [questions, setQuestions] = useState<QuizQuestion[]>(() =>
    DEFAULT_QUESTIONS.map((q) => ({ ...q, active: true }))
  );
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(() => loadLeaderboard());

  const [activeView, setActiveView] = useState<AppView>('home');
  const [studyInitialCat, setStudyInitialCat] = useState<CategoryId | 'all'>('all');

  const [config, setConfig] = useState<QuizConfig>({
    categoryId: 'all',
    difficulty: 'all',
    questionCount: 10,
    mode: 'timed',
  });

  // Active quiz session state
  const [sessionQuestions, setSessionQuestions] = useState<QuizQuestion[]>([]);
  const [sessionRecords, setSessionRecords] = useState<AnsweredRecord[]>([]);
  const [sessionScore, setSessionScore] = useState(0);
  const [sessionBestStreak, setSessionBestStreak] = useState(0);
  const [sessionCategory, setSessionCategory] = useState<CategoryId | 'all'>('all');

  // Real-time Firestore subscriptions
  useEffect(() => {
    const unsubSettings = subscribeSiteSettings((data, exists) => {
      setSiteSettings(data);
      setHasDbSettings(exists);
    });
    const unsubSlides = subscribeSlides((data) => {
      setSlides(data);
    });
    const unsubCats = subscribeCategories((data) => {
      setCategories(data);
    });
    const unsubQuestions = subscribeQuestions((data) => {
      setQuestions(data);
    });
    const unsubBoard = subscribeLeaderboard((data) => {
      if (data.length > 0) {
        setLeaderboard(data);
      }
    });

    return () => {
      unsubSettings();
      unsubSlides();
      unsubCats();
      unsubQuestions();
      unsubBoard();
    };
  }, []);

  // Sync theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(theme);
  }, [theme]);

  // Sync language attribute on <html>
  useEffect(() => {
    document.documentElement.lang = 'bn';
  }, []);

  const handleUpdateProfile = (next: LearnerProfile) => {
    setProfile(next);
    saveProfile(next);
  };

  const handleToggleSound = () => {
    setSoundEnabled((prev) => {
      const next = !prev;
      saveSoundEnabled(next);
      return next;
    });
  };

  const startQuizSession = (overrideConfig?: QuizConfig, asGuest = false) => {
    const activeCfg = overrideConfig ?? config;
    if (overrideConfig) {
      setConfig(overrideConfig);
    }

    if (asGuest && !profile.name.trim()) {
      const guestProfile: LearnerProfile = {
        name: UI_TEXT[language].guestNameDefault,
        age: profile.age,
        institution: profile.institution || UI_TEXT[language].guestInstitutionDefault,
      };
      handleUpdateProfile(guestProfile);
    }

    const activePool = questions.filter((q) => q.active !== false);
    let pool = activePool.filter((q) => {
      if (activeCfg.categoryId !== 'all' && q.categoryId !== activeCfg.categoryId) return false;
      if (activeCfg.difficulty !== 'all' && q.difficulty !== activeCfg.difficulty) return false;
      return true;
    });

    if (pool.length === 0) {
      pool = activePool.filter(
        (q) => activeCfg.categoryId === 'all' || q.categoryId === activeCfg.categoryId
      );
    }

    const selected = shuffleQuestions(pool).slice(0, activeCfg.questionCount);
    setSessionQuestions(selected);
    setSessionRecords([]);
    setSessionScore(0);
    setSessionBestStreak(0);
    setSessionCategory(activeCfg.categoryId);
    setActiveView('quiz');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleQuizComplete = (
    records: AnsweredRecord[],
    finalScore: number,
    bestStreak: number
  ) => {
    playCompletionFanfare(soundEnabled);
    setSessionRecords(records);
    setSessionScore(finalScore);
    setSessionBestStreak(bestStreak);

    if (records.length > 0) {
      const correctCount = records.filter((r) => r.isCorrect).length;
      const accuracy = Math.round((correctCount / records.length) * 100);
      const t = UI_TEXT[language];

      const payload: Omit<LeaderboardEntry, 'id'> = {
        name: profile.name.trim() || t.guestNameDefault,
        age: profile.age.trim(),
        institution: profile.institution.trim() || t.guestInstitutionDefault,
        score: finalScore,
        maxScore: records.length * 10,
        accuracy,
        categoryId: sessionCategory,
        mode: config.mode,
        difficulty: config.difficulty,
        dateIso: new Date().toISOString(),
      };

      // Optimistic local save + Firestore persistence
      const localUpdated = saveLeaderboardEntry({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        ...payload,
      });
      setLeaderboard((prev) => (prev.length > 0 ? prev : localUpdated));
      submitLeaderboardEntryToDb(payload).catch((err) => {
        console.warn('Could not persist score to Firestore:', err);
      });

      setMastery(
        recordMasteryUpdates(
          records.map((r) => ({
            categoryId: r.question.categoryId,
            isCorrect: r.isCorrect,
          }))
        )
      );
    }

    setActiveView('summary');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenStudyCategory = (categoryId: CategoryId | 'all') => {
    setStudyInitialCat(categoryId);
    setActiveView('study');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleClearLocalMastery = () => {
    setMastery(clearMasteryStorage());
  };

  const footerBrand = siteSettings.brandBn;
  const footerCopy = siteSettings.footerCopyrightBn;
  const footerNote = siteSettings.footerContactNoteBn;
  const safeAttrUrl = isSafeExternalUrl(siteSettings.footerAttributionUrl)
    ? siteSettings.footerAttributionUrl
    : 'https://x.com/RSTSBD';

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F7F4] text-[#17201C] dark:bg-[#0D1311] dark:text-[#EDF2EF]">
      <Header
        language={language}
        activeView={activeView}
        siteSettings={siteSettings}
        onNavigate={(view) => {
          if (view === 'study') setStudyInitialCat('all');
          setActiveView(view);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onQuickStart={() => startQuizSession(config, !profile.name.trim())}
      />

      <PreferencesBar
        language={language}
        theme={theme}
        soundEnabled={soundEnabled}
        activeView={activeView}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onToggleSound={handleToggleSound}
        onOpenAdmin={() => {
          setActiveView('admin');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      <main className="flex-1">
        {activeView === 'home' && (
          <HomeSetup
            language={language}
            siteSettings={siteSettings}
            slides={slides}
            categories={categories}
            questions={questions}
            leaderboard={leaderboard}
            profile={profile}
            config={config}
            onUpdateProfile={handleUpdateProfile}
            onUpdateConfig={setConfig}
            onStartQuiz={startQuizSession}
            onOpenStudyCategory={handleOpenStudyCategory}
            onOpenLeaderboard={() => {
              setActiveView('leaderboard');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {activeView === 'quiz' && (
          <QuizStage
            language={language}
            categories={categories}
            questions={sessionQuestions}
            mode={config.mode}
            soundEnabled={soundEnabled}
            onComplete={handleQuizComplete}
          />
        )}

        {activeView === 'summary' && (
          <QuizSummary
            language={language}
            categories={categories}
            profile={profile}
            records={sessionRecords}
            score={sessionScore}
            bestStreak={sessionBestStreak}
            categoryId={sessionCategory}
            onPlayAgain={() => {
              setActiveView('home');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {activeView === 'study' && (
          <StudyLibrary
            key={studyInitialCat}
            language={language}
            categories={categories}
            questions={questions}
            initialCategory={studyInitialCat}
          />
        )}

        {activeView === 'leaderboard' && (
          <LeaderboardView
            language={language}
            categories={categories}
            rewards={siteSettings.rewards}
            entries={leaderboard}
            mastery={mastery}
            onClearLocalMastery={handleClearLocalMastery}
          />
        )}

        {activeView === 'about' && (
          <AboutView
            language={language}
            onStartQuiz={() => startQuizSession(config, !profile.name.trim())}
          />
        )}

        {activeView === 'admin' && (
          <AdminPanel
            language={language}
            siteSettings={siteSettings}
            slides={slides}
            categories={categories}
            questions={questions}
            leaderboard={leaderboard}
            hasDbSettings={hasDbSettings}
          />
        )}
      </main>

      <footer className="no-print border-t border-[#E4E1D8] bg-[#F2EFE8] py-6 text-center text-xs text-[#526059] dark:border-[#1E2A25] dark:bg-[#0A0F0D] dark:text-[#8B9E95]">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 sm:flex-row sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium text-[#17201C] dark:text-[#EDF2EF]">{footerBrand}</span>
            {footerNote && (
              <>
                <span aria-hidden="true">·</span>
                <span>{footerNote}</span>
              </>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <p>
              &copy; 2025–2026 {footerCopy}{' '}
              <a
                href={safeAttrUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#14533C] underline-offset-2 hover:underline dark:text-[#6EE7B7]"
              >
                {siteSettings.footerAttributionName || '@RSTSBD'}
              </a>
            </p>
            <button
              type="button"
              onClick={() => {
                setActiveView('admin');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="text-xs font-medium text-[#526059] underline-offset-2 hover:underline dark:text-[#8B9E95] cursor-pointer"
            >
              অ্যাডমিন
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
