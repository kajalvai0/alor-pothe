import { useState } from 'react';
import { User } from 'firebase/auth';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Compass,
  LogIn,
  LogOut,
  Play,
} from 'lucide-react';
import {
  CategoryId,
  CategoryMeta,
  Difficulty,
  HeroSlide,
  Language,
  LeaderboardEntry,
  LearnerProfile,
  QuizConfig,
  QuizMode,
  QuizQuestion,
  SiteSettings,
} from '../types';
import { DIFFICULTY_LABELS, UI_TEXT } from '../data/translations';
import { HeroSlideshow } from './HeroSlideshow';
import { RewardsPodium } from './RewardsPodium';

const HERO_IMAGE = '/src/assets/images/hero_courtyard_arch_1796080747189.jpg';

interface HomeSetupProps {
  language: Language;
  siteSettings: SiteSettings;
  slides: HeroSlide[];
  categories: CategoryMeta[];
  questions: QuizQuestion[];
  leaderboard: LeaderboardEntry[];
  profile: LearnerProfile;
  config: QuizConfig;
  currentUser: User | null;
  authBusy: boolean;
  authNotice: string | null;
  onSignIn: () => Promise<boolean>;
  onSignOut: () => Promise<void>;
  onClearAuthNotice: () => void;
  onUpdateProfile: (profile: LearnerProfile) => void;
  onUpdateConfig: (config: QuizConfig) => void;
  onStartQuiz: (customConfig?: QuizConfig, asGuest?: boolean) => void;
  onOpenStudyCategory: (categoryId: CategoryId | 'all') => void;
  onOpenLeaderboard: () => void;
}

export function HomeSetup({
  language,
  siteSettings,
  slides,
  categories,
  questions,
  leaderboard,
  profile,
  config,
  currentUser,
  authBusy,
  authNotice,
  onSignIn,
  onSignOut,
  onClearAuthNotice,
  onUpdateProfile,
  onUpdateConfig,
  onStartQuiz,
  onOpenStudyCategory,
  onOpenLeaderboard,
}: HomeSetupProps) {
  const t = UI_TEXT[language];
  const diffLabels = DIFFICULTY_LABELS[language];
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const isGmailSignedIn = Boolean(currentUser?.emailVerified);

  const activeCategories = categories.filter((c) => c.active !== false);
  const activeQuestions = questions.filter((q) => q.active !== false);

  const countOptions = [5, 10, 15, 20];
  const difficulties: (Difficulty | 'all')[] = ['all', 'beginner', 'intermediate', 'scholar'];

  const categoryQuestionCounts = activeCategories.reduce<Record<string, number>>((acc, cat) => {
    acc[cat.id] = activeQuestions.filter((q) => q.categoryId === cat.id).length;
    return acc;
  }, {});

  const handleSlideAction = (slide: HeroSlide) => {
    const targetCat = slide.actionCategoryId || 'all';
    if (slide.actionType === 'study') {
      onOpenStudyCategory(targetCat);
    } else if (slide.actionType === 'leaderboard') {
      onOpenLeaderboard();
    } else {
      onStartQuiz({ ...config, categoryId: targetCat }, !profile.name.trim());
    }
  };

  const heroKicker = siteSettings.heroKickerBn;
  const heroTitle = siteSettings.heroTitleBn;
  const heroSubtitle = siteSettings.heroSubtitleBn;

  return (
    <div className="mx-auto max-w-6xl px-4 pb-14 pt-6 sm:px-6">
      {/* Interactive Showcase Slideshow */}
      <HeroSlideshow language={language} slides={slides} onSlideAction={handleSlideAction} />

      {/* 2-Column Split Hero & Quiz Setup */}
      <section className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch">
        {/* Left Column: Narrative + Setup Form */}
        <div className="flex flex-col justify-between lg:col-span-7">
          <div>
            <p className="text-xs font-semibold tracking-wide text-[#14533C] dark:text-[#6EE7B7]">
              {heroKicker}
            </p>
            <h1 className="font-display mt-2.5 text-3xl font-semibold leading-tight text-[#17201C] dark:text-[#EDF2EF] sm:text-4xl [text-wrap:balance]">
              {heroTitle}
            </h1>
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-[#4A5751] dark:text-[#A9B8B1]">
              {heroSubtitle}
            </p>
          </div>

          {/* Setup Surface */}
          <div
            id="quiz-setup-card"
            className="mt-6 rounded-xl border border-[#E4E1D8] bg-white p-5 shadow-xs dark:border-[#23312B] dark:bg-[#131C19] sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[#17201C] dark:text-[#EDF2EF]">
                {t.learnerCardTitle}
              </h2>
            </div>

            {/* Gmail Account Verification Box for Leaderboard & Professional Quiz */}
            <div
              className={`mt-3 rounded-lg border p-3.5 text-xs ${
                isGmailSignedIn
                  ? 'border-[#059669]/30 bg-[#ECFDF5] text-[#065F46] dark:border-[#10B981]/30 dark:bg-[#0E2920] dark:text-[#A7F3D0]'
                  : 'border-[#B88933]/35 bg-[#FEFCE8] text-[#713F12] dark:border-[#B88933]/35 dark:bg-[#231D0F] dark:text-[#FDE68A]'
              }`}
            >
              {isGmailSignedIn && currentUser ? (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#059669] dark:text-[#34D399]" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="font-semibold truncate">
                        লগইনকৃত জিমেইল: {currentUser.email}
                      </p>
                      <p className="opacity-85">
                        পেশাদার কুইজের স্কোর সরাসরি লিডারবোর্ডে যুক্ত হবে।
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onSignOut}
                    disabled={authBusy}
                    className="inline-flex items-center gap-1 rounded-md border border-current/25 px-2.5 py-1 text-[11px] font-semibold hover:bg-black/5 dark:hover:bg-white/10 whitespace-nowrap cursor-pointer"
                  >
                    <LogOut className="h-3 w-3" aria-hidden="true" />
                    <span>সাইন আউট</span>
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">
                      লিডারবোর্ডে নাম উঠাতে জিমেইল দিয়ে লগইন করুন
                    </p>
                    <p className="mt-0.5 opacity-90">
                      পেশাদার কুইজ খেলে আপনার স্কোর লিডারবোর্ডে সংরক্ষণ করতে জিমেইল অ্যাকাউন্ট দিয়ে লগইন আবশ্যক।
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onSignIn}
                    disabled={authBusy}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#14533C] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0F422F] dark:bg-[#10B981] dark:text-[#081C15] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{authBusy ? 'লগইন হচ্ছে...' : 'জিমেইল দিয়ে লগইন'}</span>
                  </button>
                </div>
              )}
            </div>

            {authNotice && (
              <div
                role="alert"
                className="mt-3 flex items-start justify-between gap-2 rounded-lg border border-[#DC2626]/30 bg-[#FEF2F2] px-3.5 py-2.5 text-xs text-[#991B1B] dark:border-[#EF4444]/35 dark:bg-[#2A1215] dark:text-[#FCA5A5]"
              >
                <div className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{authNotice}</span>
                </div>
                <button
                  type="button"
                  onClick={onClearAuthNotice}
                  className="text-[11px] font-semibold underline cursor-pointer shrink-0"
                >
                  বন্ধ করুন
                </button>
              </div>
            )}

            {/* Learner Details Row */}
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="learner-name"
                  className="block text-xs font-medium text-[#526059] dark:text-[#9CAEA6]"
                >
                  {t.nameLabel}
                </label>
                <input
                  id="learner-name"
                  type="text"
                  value={profile.name}
                  onChange={(e) => onUpdateProfile({ ...profile, name: e.target.value })}
                  placeholder={t.namePlaceholder}
                  className="mt-1 w-full rounded-lg border border-[#D8D4C8] bg-[#FAF9F6] px-3 py-2 text-sm text-[#17201C] placeholder-[#8A958F] focus:border-[#14533C] focus:outline-none focus:ring-1 focus:ring-[#14533C] dark:border-[#2A3A33] dark:bg-[#0D1311] dark:text-[#EDF2EF] dark:placeholder-[#65756E] dark:focus:border-[#6EE7B7]"
                />
              </div>

              <div>
                <label
                  htmlFor="learner-age"
                  className="block text-xs font-medium text-[#526059] dark:text-[#9CAEA6]"
                >
                  {t.ageLabel}
                </label>
                <input
                  id="learner-age"
                  type="text"
                  value={profile.age}
                  onChange={(e) => onUpdateProfile({ ...profile, age: e.target.value })}
                  placeholder={t.agePlaceholder}
                  className="mt-1 w-full rounded-lg border border-[#D8D4C8] bg-[#FAF9F6] px-3 py-2 text-sm text-[#17201C] placeholder-[#8A958F] focus:border-[#14533C] focus:outline-none focus:ring-1 focus:ring-[#14533C] dark:border-[#2A3A33] dark:bg-[#0D1311] dark:text-[#EDF2EF] dark:placeholder-[#65756E] dark:focus:border-[#6EE7B7]"
                />
              </div>

              <div>
                <label
                  htmlFor="learner-inst"
                  className="block text-xs font-medium text-[#526059] dark:text-[#9CAEA6]"
                >
                  {t.institutionLabel}
                </label>
                <input
                  id="learner-inst"
                  type="text"
                  value={profile.institution}
                  onChange={(e) => onUpdateProfile({ ...profile, institution: e.target.value })}
                  placeholder={t.institutionPlaceholder}
                  className="mt-1 w-full rounded-lg border border-[#D8D4C8] bg-[#FAF9F6] px-3 py-2 text-sm text-[#17201C] placeholder-[#8A958F] focus:border-[#14533C] focus:outline-none focus:ring-1 focus:ring-[#14533C] dark:border-[#2A3A33] dark:bg-[#0D1311] dark:text-[#EDF2EF] dark:placeholder-[#65756E] dark:focus:border-[#6EE7B7]"
                />
              </div>
            </div>

            {/* Category & Question Count */}
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="quiz-category"
                  className="block text-xs font-medium text-[#526059] dark:text-[#9CAEA6]"
                >
                  {t.categoryLabel}
                </label>
                <select
                  id="quiz-category"
                  value={config.categoryId}
                  onChange={(e) =>
                    onUpdateConfig({ ...config, categoryId: e.target.value as CategoryId | 'all' })
                  }
                  className="mt-1 w-full rounded-lg border border-[#D8D4C8] bg-[#FAF9F6] px-3 py-2 text-sm text-[#17201C] focus:border-[#14533C] focus:outline-none focus:ring-1 focus:ring-[#14533C] dark:border-[#2A3A33] dark:bg-[#0D1311] dark:text-[#EDF2EF]"
                >
                  <option value="all">{t.allCategories}</option>
                  {activeCategories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat[language].name} ({categoryQuestionCounts[cat.id] ?? 0})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <span className="block text-xs font-medium text-[#526059] dark:text-[#9CAEA6]">
                  {t.countLabel}
                </span>
                <div className="mt-1 grid grid-cols-4 gap-1.5 rounded-lg bg-[#F1EFE9] p-1 dark:bg-[#0D1311]">
                  {countOptions.map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => onUpdateConfig({ ...config, questionCount: cnt })}
                      className={`rounded-md py-1.5 text-xs font-semibold tabular-nums transition-colors cursor-pointer whitespace-nowrap ${
                        config.questionCount === cnt
                          ? 'bg-white text-[#14533C] shadow-xs dark:bg-[#1E2B26] dark:text-[#6EE7B7]'
                          : 'text-[#526059] hover:text-[#17201C] dark:text-[#9CAEA6]'
                      }`}
                    >
                      {cnt}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Difficulty & Mode */}
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <span className="block text-xs font-medium text-[#526059] dark:text-[#9CAEA6]">
                  {t.difficultyLabel}
                </span>
                <div className="mt-1 grid grid-cols-4 gap-1 rounded-lg bg-[#F1EFE9] p-1 dark:bg-[#0D1311]">
                  {difficulties.map((diff) => (
                    <button
                      key={diff}
                      type="button"
                      onClick={() => onUpdateConfig({ ...config, difficulty: diff })}
                      className={`truncate rounded-md px-2 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                        config.difficulty === diff
                          ? 'bg-white text-[#14533C] shadow-xs dark:bg-[#1E2B26] dark:text-[#6EE7B7]'
                          : 'text-[#526059] hover:text-[#17201C] dark:text-[#9CAEA6]'
                      }`}
                    >
                      {diffLabels[diff]}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-xs font-medium text-[#526059] dark:text-[#9CAEA6]">
                  {t.modeLabel}
                </span>
                <div className="mt-1 grid grid-cols-2 gap-1 rounded-lg bg-[#F1EFE9] p-1 dark:bg-[#0D1311]">
                  {(['timed', 'relaxed'] as QuizMode[]).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => onUpdateConfig({ ...config, mode })}
                      className={`inline-flex items-center justify-center gap-1.5 truncate rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                        config.mode === mode
                          ? 'bg-white text-[#14533C] shadow-xs dark:bg-[#1E2B26] dark:text-[#6EE7B7]'
                          : 'text-[#526059] hover:text-[#17201C] dark:text-[#9CAEA6]'
                      }`}
                    >
                      {mode === 'timed' ? (
                        <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      ) : (
                        <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      )}
                      <span className="truncate">
                        {mode === 'timed' ? t.modeTimed : t.modeRelaxed}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="mt-5 flex flex-wrap items-center gap-3">
              {config.mode === 'timed' && !isGmailSignedIn ? (
                <>
                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={async () => {
                      const ok = await onSignIn();
                      if (ok) {
                        onStartQuiz(config, false);
                      }
                    }}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#14533C] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0F422F] disabled:opacity-60 dark:bg-[#10B981] dark:text-[#081C15] dark:hover:bg-[#34D399] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <LogIn className="h-4 w-4" aria-hidden="true" />
                    <span>জিমেইল লগইন করে পেশাদার কুইজ খেলুন</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onStartQuiz({ ...config, mode: 'relaxed' }, true)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#D8D4C8] bg-transparent px-4 py-2.5 text-sm font-medium text-[#37433E] transition-colors hover:bg-[#F1EFE9] dark:border-[#2A3A33] dark:text-[#C5D1CC] dark:hover:bg-[#1C2824] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>{t.quickGuestBtn}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => onStartQuiz(config, false)}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#14533C] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0F422F] dark:bg-[#10B981] dark:text-[#081C15] dark:hover:bg-[#34D399] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Play className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {config.mode === 'timed' ? t.startQuizBtn : 'স্বচ্ছন্দ অনুশীলন শুরু করো'}
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Architectural Hero Image matching full column height */}
        <div className="relative overflow-hidden rounded-xl border border-[#E4E1D8] bg-[#E8E4DA] dark:border-[#23312B] dark:bg-[#141D1A] lg:col-span-5">
          {!heroImgFailed ? (
            <img
              src={HERO_IMAGE}
              alt={t.heroImageCaption}
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="h-64 w-full object-cover sm:h-80 lg:h-full"
            />
          ) : (
            <div className="flex h-64 w-full flex-col items-center justify-center bg-gradient-to-br from-[#14533C] to-[#0D2E22] p-8 text-center text-white lg:h-full">
              <Compass className="h-12 w-12 text-[#EAB308]" aria-hidden="true" />
              <p className="font-display mt-4 text-xl font-medium">
                {siteSettings.brandBn}
              </p>
            </div>
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-5 text-white">
            <p className="font-arabic text-lg tracking-wide text-[#FDE68A]" dir="rtl" lang="ar">
              طَلَبُ الْعِلْمِ فَرِيضَةٌ
            </p>
            <p className="mt-1 text-sm font-medium text-white/95">{t.heroImageCaption}</p>
          </div>
        </div>
      </section>

      {/* Full-width 4-column summary strip */}
      <section
        aria-label="প্ল্যাটফর্মের মূল বৈশিষ্ট্য"
        className="mt-8 grid grid-cols-2 divide-y divide-[#E4E1D8] rounded-xl border border-[#E4E1D8] bg-white dark:divide-[#23312B] dark:border-[#23312B] dark:bg-[#131C19] sm:grid-cols-4 sm:divide-x sm:divide-y-0"
      >
        <div className="px-5 py-4">
          <p className="font-mono-num text-2xl font-semibold text-[#14533C] dark:text-[#6EE7B7]">
            {String(activeCategories.length).padStart(2, '0')}
          </p>
          <p className="mt-1 text-xs font-medium text-[#526059] dark:text-[#9CAEA6]">
            {t.statCategories}
          </p>
        </div>
        <div className="px-5 py-4">
          <p className="font-mono-num text-2xl font-semibold text-[#14533C] dark:text-[#6EE7B7]">
            {activeQuestions.length}
          </p>
          <p className="mt-1 text-xs font-medium text-[#526059] dark:text-[#9CAEA6]">
            {t.statQuestions}
          </p>
        </div>
        <div className="px-5 py-4">
          <p className="font-display text-2xl font-semibold text-[#14533C] dark:text-[#6EE7B7]">
            বাংলা
          </p>
          <p className="mt-1 text-xs font-medium text-[#526059] dark:text-[#9CAEA6]">
            {t.statLanguages}
          </p>
        </div>
        <div className="px-5 py-4">
          <p className="font-display text-2xl font-semibold text-[#14533C] dark:text-[#6EE7B7]">
            সনদ
          </p>
          <p className="mt-1 text-xs font-medium text-[#526059] dark:text-[#9CAEA6]">
            {t.statCert}
          </p>
        </div>
      </section>

      {/* Category Explorer Grid */}
      <section className="mt-12">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#17201C] dark:text-[#EDF2EF]">
            {t.exploreCategoriesHeading}
          </h2>
          <p className="mt-1 text-sm text-[#526059] dark:text-[#9CAEA6]">
            {t.exploreCategoriesSub}
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {activeCategories.map((cat, idx) => {
            const count = categoryQuestionCounts[cat.id] ?? 0;
            return (
              <article
                key={cat.id}
                className="flex flex-col justify-between rounded-xl border border-[#E4E1D8] bg-white p-5 transition-colors hover:border-[#B9B3A3] dark:border-[#23312B] dark:bg-[#131C19] dark:hover:border-[#374B42]"
              >
                <div>
                  <div className="flex items-center gap-2 text-xs text-[#526059] dark:text-[#9CAEA6]">
                    <span className="font-mono-num font-semibold text-[#14533C] dark:text-[#6EE7B7]">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{cat[language].subtitle}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{count}</span>
                  </div>
                  <h3 className="mt-2 text-lg font-semibold text-[#17201C] dark:text-[#EDF2EF]">
                    {cat[language].name}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#4A5751] dark:text-[#A9B8B1]">
                    {cat[language].description}
                  </p>
                </div>

                <div className="mt-5 flex items-center gap-2 border-t border-[#EEECE5] pt-4 dark:border-[#1E2A25]">
                  <button
                    type="button"
                    disabled={count === 0}
                    onClick={() =>
                      onStartQuiz(
                        {
                          ...config,
                          categoryId: cat.id,
                          questionCount: Math.max(1, Math.min(config.questionCount, count)),
                        },
                        false
                      )
                    }
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#14533C] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0F422F] disabled:opacity-45 dark:bg-[#10B981] dark:text-[#081C15] dark:hover:bg-[#34D399] whitespace-nowrap cursor-pointer"
                  >
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t.startTopicQuiz}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenStudyCategory(cat.id)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#D8D4C8] px-3.5 py-2 text-xs font-medium text-[#37433E] transition-colors hover:bg-[#F1EFE9] dark:border-[#2A3A33] dark:text-[#C5D1CC] dark:hover:bg-[#1C2824] whitespace-nowrap cursor-pointer"
                  >
                    <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t.studyTopic}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* 1st, 2nd & 3rd Place Prizes & Current Podium */}
      <RewardsPodium
        language={language}
        rewards={siteSettings.rewards}
        topEntries={leaderboard.slice(0, 3)}
        onOpenLeaderboard={onOpenLeaderboard}
      />
    </div>
  );
}
