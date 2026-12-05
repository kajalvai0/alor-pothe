import { useEffect, useState } from 'react';
import { User, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import {
  AnsweredRecord,
  AppView,
  BlogPost,
  CategoryId,
  CategoryMeta,
  HeroSlide,
  Language,
  LeaderboardEntry,
  LearnerProfile,
  LibraryBook,
  MasteryMap,
  QuizConfig,
  QuizMode,
  QuizQuestion,
  SiteSettings,
  ThemeMode,
} from './types';
import { auth, googleProvider } from './firebase';
import { QUESTIONS as DEFAULT_QUESTIONS } from './data/questions';
import { CATEGORIES as DEFAULT_CATEGORIES, UI_TEXT } from './data/translations';
import { DEFAULT_SITE_SETTINGS, DEFAULT_SLIDES } from './data/defaults';
import { DEFAULT_BLOGS, DEFAULT_BOOKS } from './data/booksAndBlogs';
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
  subscribeBlogs,
  subscribeBooks,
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
import { BlogView } from './components/BlogView';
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

export default function App() {
  const language: Language = 'bn';
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => loadSoundEnabled());
  const [profile, setProfile] = useState<LearnerProfile>(() => loadProfile());
  const [mastery, setMastery] = useState<MasteryMap>(() => loadMastery());

  // Firebase Auth user state (used for Gmail sign-in on professional quizzes & leaderboard)
  const [currentUser, setCurrentUser] = useState<User | null>(auth.currentUser);
  const [authBusy, setAuthBusy] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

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
  const [books, setBooks] = useState<LibraryBook[]>(DEFAULT_BOOKS);
  const [blogs, setBlogs] = useState<BlogPost[]>(DEFAULT_BLOGS);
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
  const [sessionMode, setSessionMode] = useState<QuizMode>('timed');
  const [sessionSubmittedToBoard, setSessionSubmittedToBoard] = useState(false);

  // Track Firebase Google/Gmail Auth session
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setCurrentUser(u);
      if (u?.emailVerified) {
        setAuthNotice(null);
        setProfile((prev) => {
          if (!prev.name.trim() && u.displayName) {
            const next = { ...prev, name: u.displayName };
            saveProfile(next);
            return next;
          }
          return prev;
        });
      }
    });
    return () => unsub();
  }, []);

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
    const unsubBooks = subscribeBooks((data) => {
      setBooks(data);
    });
    const unsubBlogs = subscribeBlogs((data) => {
      setBlogs(data);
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
      unsubBooks();
      unsubBlogs();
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

  const handlePlayerSignIn = async (): Promise<boolean> => {
    setAuthBusy(true);
    setAuthNotice(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (cred.user?.displayName && !profile.name.trim()) {
        handleUpdateProfile({ ...profile, name: cred.user.displayName });
      }
      return Boolean(cred.user?.emailVerified);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthNotice('জিমেইল লগইন সম্পন্ন হয়নি। অনুগ্রহ করে আবার চেষ্টা করুন।');
      }
      return false;
    } finally {
      setAuthBusy(false);
    }
  };

  const handlePlayerSignOut = async (): Promise<void> => {
    setAuthBusy(true);
    try {
      await signOut(auth);
    } finally {
      setAuthBusy(false);
    }
  };

  const startQuizSession = (overrideConfig?: QuizConfig, asGuest = false) => {
    const activeCfg = overrideConfig ?? config;
    const isVerifiedUser = Boolean(auth.currentUser?.emailVerified);

    // Require Gmail login for professional timed quiz (leaderboard eligible)
    if (activeCfg.mode === 'timed' && !isVerifiedUser) {
      setConfig(activeCfg);
      setAuthNotice(
        'পেশাদার কুইজ খেলে লিডারবোর্ডে নাম উঠাতে আপনার জিমেইল অ্যাকাউন্ট দিয়ে লগইন করুন, অথবা লগইন ছাড়াই স্বচ্ছন্দ অনুশীলন বেছে নিন।'
      );
      setActiveView('home');
      window.setTimeout(() => {
        document.getElementById('quiz-setup-card')?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
      return;
    }

    setAuthNotice(null);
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
    setSessionMode(activeCfg.mode);
    setSessionSubmittedToBoard(false);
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

    const canSubmitToBoard =
      sessionMode === 'timed' && Boolean(auth.currentUser?.emailVerified);
    setSessionSubmittedToBoard(canSubmitToBoard);

    if (records.length > 0) {
      const correctCount = records.filter((r) => r.isCorrect).length;
      const accuracy = Math.round((correctCount / records.length) * 100);
      const t = UI_TEXT[language];

      if (canSubmitToBoard && auth.currentUser) {
        const displayPlayerName =
          profile.name.trim() || auth.currentUser.displayName?.trim() || t.guestNameDefault;
        const payload: Omit<LeaderboardEntry, 'id' | 'uid'> = {
          name: displayPlayerName,
          age: profile.age.trim(),
          institution: profile.institution.trim() || t.guestInstitutionDefault,
          score: finalScore,
          maxScore: records.length * 10,
          accuracy,
          categoryId: sessionCategory,
          mode: 'timed',
          difficulty: config.difficulty,
          dateIso: new Date().toISOString(),
        };

        const localUpdated = saveLeaderboardEntry({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          uid: auth.currentUser.uid,
          ...payload,
        });
        setLeaderboard((prev) => (prev.length > 0 ? prev : localUpdated));
        submitLeaderboardEntryToDb(payload).catch((err) => {
          console.warn('Could not persist score to Firestore:', err);
          setSessionSubmittedToBoard(false);
        });
      }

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
  const footerAttrLabel =
    !siteSettings.footerAttributionName || siteSettings.footerAttributionName === '@RSTSBD'
      ? 'Rstsbd'
      : siteSettings.footerAttributionName;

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
        onQuickStart={() => startQuizSession(config, !currentUser?.emailVerified && config.mode === 'relaxed')}
      />

      <PreferencesBar
        language={language}
        theme={theme}
        soundEnabled={soundEnabled}
        currentUser={currentUser}
        authBusy={authBusy}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onToggleSound={handleToggleSound}
        onSignIn={handlePlayerSignIn}
        onSignOut={handlePlayerSignOut}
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
            currentUser={currentUser}
            authBusy={authBusy}
            authNotice={authNotice}
            onSignIn={handlePlayerSignIn}
            onSignOut={handlePlayerSignOut}
            onClearAuthNotice={() => setAuthNotice(null)}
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
            mode={sessionMode}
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
            sessionMode={sessionMode}
            submittedToLeaderboard={sessionSubmittedToBoard}
            currentUser={currentUser}
            authBusy={authBusy}
            onSignIn={handlePlayerSignIn}
            onOpenLeaderboard={() => {
              setActiveView('leaderboard');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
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
            books={books}
            initialCategory={studyInitialCat}
          />
        )}

        {activeView === 'blog' && (
          <BlogView
            categories={categories}
            blogs={blogs}
            questions={questions}
            currentUser={currentUser}
            authBusy={authBusy}
            onSignIn={handlePlayerSignIn}
            onPlayBlogCategory={(catId) => {
              const mode: QuizMode = currentUser?.emailVerified ? 'timed' : 'relaxed';
              startQuizSession(
                { ...config, categoryId: catId, mode },
                mode === 'relaxed'
              );
            }}
          />
        )}

        {activeView === 'leaderboard' && (
          <LeaderboardView
            language={language}
            categories={categories}
            rewards={siteSettings.rewards}
            entries={leaderboard}
            mastery={mastery}
            currentUser={currentUser}
            authBusy={authBusy}
            onSignIn={handlePlayerSignIn}
            onClearLocalMastery={handleClearLocalMastery}
          />
        )}

        {activeView === 'about' && (
          <AboutView
            language={language}
            onStartQuiz={() => startQuizSession(config, false)}
          />
        )}

        {activeView === 'admin' && (
          <AdminPanel
            language={language}
            siteSettings={siteSettings}
            slides={slides}
            categories={categories}
            questions={questions}
            books={books}
            blogs={blogs}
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
              &copy; ২০২৫–২০২৬ {footerCopy}{' '}
              <button
                type="button"
                onClick={() => {
                  setActiveView('admin');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="font-semibold text-[#14533C] underline-offset-2 hover:underline dark:text-[#6EE7B7] cursor-pointer"
              >
                {footerAttrLabel}
              </button>
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
