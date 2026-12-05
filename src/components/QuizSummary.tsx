import { useState } from 'react';
import { User } from 'firebase/auth';
import {
  Award,
  CheckCircle2,
  Download,
  LogIn,
  Printer,
  RotateCcw,
  Trophy,
  XCircle,
} from 'lucide-react';
import {
  AnsweredRecord,
  CategoryId,
  CategoryMeta,
  Language,
  LearnerProfile,
  QuizMode,
} from '../types';
import { UI_TEXT } from '../data/translations';
import { downloadCertificatePng, SEAL_IMAGE_PATH } from '../utils/certificate';

interface QuizSummaryProps {
  language: Language;
  categories: CategoryMeta[];
  profile: LearnerProfile;
  records: AnsweredRecord[];
  score: number;
  bestStreak: number;
  categoryId: CategoryId | 'all';
  sessionMode: QuizMode;
  submittedToLeaderboard: boolean;
  currentUser: User | null;
  authBusy: boolean;
  onSignIn: () => Promise<boolean>;
  onOpenLeaderboard: () => void;
  onPlayAgain: () => void;
}

export function QuizSummary({
  language,
  categories,
  profile,
  records,
  score,
  bestStreak,
  categoryId,
  sessionMode,
  submittedToLeaderboard,
  currentUser,
  authBusy,
  onSignIn,
  onOpenLeaderboard,
  onPlayAgain,
}: QuizSummaryProps) {
  const t = UI_TEXT[language];
  const [sealFailed, setSealFailed] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const totalAnswered = records.length;
  const correctCount = records.filter((r) => r.isCorrect).length;
  const accuracy = totalAnswered > 0 ? Math.round((correctCount / totalAnswered) * 100) : 0;
  const maxPossibleBase = totalAnswered * 10;
  const avgTime =
    totalAnswered > 0
      ? Math.round(records.reduce((s, r) => s + r.timeSpentSeconds, 0) / totalAnswered)
      : 0;

  const getRankTitle = () => {
    if (accuracy >= 85) return 'আলোকিত মনীষী';
    if (accuracy >= 65) return 'মনোযোগী অভিযাত্রী';
    return 'উদীয়মান জ্ঞানান্বেষী';
  };

  const rankTitle = getRankTitle();
  const displayName = profile.name.trim() || t.guestNameDefault;
  const categoryLabel =
    categoryId === 'all'
      ? t.allCategories
      : categories.find((c) => c.id === categoryId)?.bn.name ?? categoryId;

  const formattedDate = new Intl.DateTimeFormat('bn-BD', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(new Date());

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await downloadCertificatePng({
        profile,
        score,
        maxScore: Math.max(score, maxPossibleBase),
        accuracy,
        categoryId,
        categoryName: categoryLabel,
        language,
        rankTitle,
      });
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 pb-16 pt-6 sm:px-6">
      {/* Header Summary Card */}
      <div className="no-print rounded-xl border border-[#E4E1D8] bg-white p-6 dark:border-[#23312B] dark:bg-[#131C19] sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-semibold text-[#17201C] dark:text-[#EDF2EF] sm:text-3xl">
              {t.summaryHeading}
            </h1>
            <p className="mt-1 text-sm text-[#526059] dark:text-[#9CAEA6]">
              {t.summarySubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onPlayAgain}
            className="inline-flex items-center gap-2 self-start rounded-lg bg-[#14533C] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0F422F] dark:bg-[#10B981] dark:text-[#081C15] dark:hover:bg-[#34D399] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>{t.playAgainBtn}</span>
          </button>
        </div>

        {/* Metrics Row */}
        <div className="mt-6 grid grid-cols-2 divide-y divide-[#E4E1D8] rounded-xl border border-[#E4E1D8] bg-[#FAF9F6] dark:divide-[#23312B] dark:border-[#23312B] dark:bg-[#0E1513] sm:grid-cols-5 sm:divide-x sm:divide-y-0">
          <div className="p-4">
            <p className="text-xs text-[#526059] dark:text-[#9CAEA6]">{t.finalScore}</p>
            <p className="font-mono-num mt-1 text-2xl font-semibold text-[#14533C] dark:text-[#6EE7B7]">
              {score}
            </p>
          </div>
          <div className="p-4">
            <p className="text-xs text-[#526059] dark:text-[#9CAEA6]">{t.accuracyLabel}</p>
            <p className="font-mono-num mt-1 text-2xl font-semibold text-[#17201C] dark:text-[#EDF2EF]">
              {accuracy}%
            </p>
          </div>
          <div className="p-4">
            <p className="text-xs text-[#526059] dark:text-[#9CAEA6]">{t.bestStreakLabel}</p>
            <p className="font-mono-num mt-1 text-2xl font-semibold text-[#17201C] dark:text-[#EDF2EF]">
              {bestStreak}
            </p>
          </div>
          <div className="p-4">
            <p className="text-xs text-[#526059] dark:text-[#9CAEA6]">{t.avgTimeLabel}</p>
            <p className="font-mono-num mt-1 text-2xl font-semibold text-[#17201C] dark:text-[#EDF2EF]">
              {avgTime}সে.
            </p>
          </div>
          <div className="col-span-2 p-4 sm:col-span-1">
            <p className="text-xs text-[#526059] dark:text-[#9CAEA6]">{t.rankLabel}</p>
            <p className="mt-1 text-base font-semibold text-[#B88933] dark:text-[#FBBF24]">
              {rankTitle}
            </p>
          </div>
        </div>

        {/* Leaderboard Eligibility & Recording Status */}
        <div
          className={`mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs ${
            submittedToLeaderboard
              ? 'border-[#059669]/30 bg-[#ECFDF5] text-[#065F46] dark:border-[#10B981]/30 dark:bg-[#0E2920] dark:text-[#A7F3D0]'
              : 'border-[#B88933]/35 bg-[#FEFCE8] text-[#713F12] dark:border-[#B88933]/35 dark:bg-[#231D0F] dark:text-[#FDE68A]'
          }`}
        >
          {submittedToLeaderboard ? (
            <>
              <div className="flex items-center gap-2">
                <Trophy className="h-4 w-4 shrink-0 text-[#059669] dark:text-[#34D399]" aria-hidden="true" />
                <span>
                  আপনার পেশাদার কুইজের ফলাফল ({currentUser?.email}) লিডারবোর্ডে সফলভাবে যুক্ত হয়েছে।
                </span>
              </div>
              <button
                type="button"
                onClick={onOpenLeaderboard}
                className="font-semibold underline underline-offset-2 whitespace-nowrap cursor-pointer"
              >
                লিডারবোর্ড দেখুন →
              </button>
            </>
          ) : (
            <>
              <p>
                {sessionMode === 'relaxed'
                  ? 'স্বচ্ছন্দ অনুশীলন মোডের স্কোর লিডারবোর্ডে যুক্ত হয় না। লিডারবোর্ডে নাম উঠাতে জিমেইল দিয়ে লগইন করে পেশাদার কুইজ খেলুন।'
                  : 'লিডারবোর্ডে নাম উঠাতে যাচাইকৃত জিমেইল অ্যাকাউন্ট দিয়ে লগইন করে পেশাদার কুইজ খেলুন।'}
              </p>
              {!currentUser?.emailVerified && (
                <button
                  type="button"
                  onClick={onSignIn}
                  disabled={authBusy}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#14533C] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0F422F] dark:bg-[#10B981] dark:text-[#081C15] whitespace-nowrap cursor-pointer"
                >
                  <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>জিমেইল দিয়ে লগইন</span>
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Printable Certificate Section */}
      <section className="mt-8">
        <div className="no-print flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#17201C] dark:text-[#EDF2EF]">
              {t.certificateHeading}
            </h2>
            <p className="mt-1 text-sm text-[#526059] dark:text-[#9CAEA6]">
              {t.certificateSub}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownload}
              disabled={downloading}
              className="inline-flex items-center gap-2 rounded-lg bg-[#14533C] px-4 py-2 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-[#0F422F] disabled:opacity-60 dark:bg-[#10B981] dark:text-[#081C15] whitespace-nowrap cursor-pointer"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>{t.downloadPngBtn}</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-lg border border-[#D8D4C8] bg-white px-4 py-2 text-xs sm:text-sm font-medium text-[#37433E] transition-colors hover:bg-[#F1EFE9] dark:border-[#2A3A33] dark:bg-[#131C19] dark:text-[#C5D1CC] dark:hover:bg-[#1C2824] whitespace-nowrap cursor-pointer"
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              <span>{t.printCertBtn}</span>
            </button>
          </div>
        </div>

        {/* Visual Certificate Preview */}
        <div className="print-only-area mt-4 rounded-xl border-4 border-[#14533C] bg-[#FBF9F4] p-3 text-center text-[#17201C] shadow-sm dark:border-[#10B981]">
          <div className="rounded-lg border-2 border-[#B88933] px-5 py-8 sm:px-10 sm:py-10">
            <div className="mx-auto h-20 w-20 overflow-hidden rounded-full border-2 border-[#B88933] bg-[#F4F0E6]">
              {!sealFailed ? (
                <img
                  src={SEAL_IMAGE_PATH}
                  alt="জ্ঞান সম্মাননা সীলমোহর"
                  referrerPolicy="no-referrer"
                  onError={() => setSealFailed(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-[#B88933]">
                  <Award className="h-10 w-10" aria-hidden="true" />
                </div>
              )}
            </div>

            <p className="mt-4 text-xs font-semibold tracking-widest text-[#14533C]">
              আলোর পথে সফর · সার্বজনীন জ্ঞানচর্চা
            </p>

            <h3 className="font-display mt-2 text-2xl font-bold text-[#17201C] sm:text-3xl">
              {t.certificateHeading}
            </h3>

            <div className="mx-auto my-4 h-px w-40 bg-[#B88933]/60" />

            <p className="text-sm text-[#4A5751]">{t.certLine1}</p>
            <p className="font-display mt-2 text-2xl font-bold text-[#14533C] sm:text-4xl">
              {displayName}
            </p>
            {(profile.institution.trim() || profile.age.trim()) && (
              <p className="mt-1 text-xs font-medium text-[#526059]">
                {[profile.institution.trim(), profile.age.trim()].filter(Boolean).join(' · ')}
              </p>
            )}

            <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-[#2B3631]">
              {t.certLine2}
            </p>

            <p className="mt-3 text-xs font-semibold text-[#14533C]">
              {categoryLabel} · {rankTitle}
            </p>

            <div className="mx-auto mt-6 grid max-w-xl grid-cols-3 divide-x divide-[#D8D1C0] rounded-lg border border-[#D8D1C0] bg-[#F3EFE5] py-3">
              <div>
                <p className="text-[11px] text-[#526059]">{t.finalScore}</p>
                <p className="font-mono-num text-base font-bold text-[#17201C]">
                  {score}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#526059]">{t.accuracyLabel}</p>
                <p className="font-mono-num text-base font-bold text-[#17201C]">
                  {accuracy}%
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#526059]">
                  তারিখ
                </p>
                <p className="text-xs font-semibold text-[#17201C] mt-1">{formattedDate}</p>
              </div>
            </div>

            <p className="font-display mt-6 text-sm italic text-[#526059]">
              {t.certFooterBlessing}
            </p>
          </div>
        </div>
      </section>

      {/* Question-by-Question Review */}
      <section className="no-print mt-10">
        <h2 className="font-display text-xl font-semibold text-[#17201C] dark:text-[#EDF2EF]">
          {t.reviewAnswersHeading}
        </h2>
        <div className="mt-4 space-y-3">
          {records.map((rec, idx) => {
            const loc = rec.question[language];
            const cat =
              categories.find((c) => c.id === rec.question.categoryId)?.[language].name ??
              rec.question.categoryId;
            return (
              <div
                key={rec.question.id + '-' + idx}
                className="rounded-xl border border-[#E4E1D8] bg-white p-5 dark:border-[#23312B] dark:bg-[#131C19]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-[#526059] dark:text-[#9CAEA6]">
                    <span className="font-mono-num font-semibold">0{idx + 1}</span> · {cat}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                      rec.isCorrect
                        ? 'text-[#059669] dark:text-[#34D399]'
                        : 'text-[#DC2626] dark:text-[#F87171]'
                    }`}
                  >
                    {rec.isCorrect ? (
                      <>
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        <span>{t.correctStatus}</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="h-4 w-4" aria-hidden="true" />
                        <span>{t.wrongStatus}</span>
                      </>
                    )}
                  </span>
                </div>

                <h3 className="mt-2 text-base font-semibold text-[#17201C] dark:text-[#EDF2EF]">
                  {loc.question}
                </h3>

                {!rec.isCorrect && (
                  <p className="mt-2 text-xs font-medium text-[#065F46] dark:text-[#6EE7B7]">
                    {t.correctAnswerWas} {loc.options[rec.question.correctIndex]}
                  </p>
                )}

                <p className="mt-2 text-sm leading-relaxed text-[#4A5751] dark:text-[#A9B8B1]">
                  {loc.explanation}
                </p>
                <p className="mt-1.5 text-xs text-[#6B7771] dark:text-[#7E9088]">
                  {t.sourceLabel} {loc.reference}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
