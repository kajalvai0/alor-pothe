import { useState } from 'react';
import { User } from 'firebase/auth';
import { CheckCircle2, LogIn, Trash2, Trophy } from 'lucide-react';
import { CategoryMeta, Language, LeaderboardEntry, MasteryMap, RewardTier } from '../types';
import { UI_TEXT } from '../data/translations';
import { RewardsPodium } from './RewardsPodium';

interface LeaderboardViewProps {
  language: Language;
  categories: CategoryMeta[];
  rewards: [RewardTier, RewardTier, RewardTier];
  entries: LeaderboardEntry[];
  mastery: MasteryMap;
  currentUser: User | null;
  authBusy: boolean;
  onSignIn: () => Promise<boolean>;
  onClearLocalMastery: () => void;
}

export function LeaderboardView({
  language,
  categories,
  rewards,
  entries,
  mastery,
  currentUser,
  authBusy,
  onSignIn,
  onClearLocalMastery,
}: LeaderboardViewProps) {
  const t = UI_TEXT[language];
  const [confirmingClear, setConfirmingClear] = useState(false);

  const activeCategories = categories.filter((c) => c.active !== false);

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#17201C] dark:text-[#EDF2EF] sm:text-3xl">
            {t.leaderboardTitle}
          </h1>
          <p className="mt-1 text-sm text-[#526059] dark:text-[#9CAEA6]">
            ফায়ারবেস-সংরক্ষিত শীর্ষ ফলাফল, ১ম-২য়-৩য় স্থান অর্জনকারীদের উপহার ও আপনার বিষয়ভিত্তিক দক্ষতা।
          </p>
        </div>

        {Object.values(mastery).some((m) => m.answered > 0) && (
          <div className="flex items-center gap-2">
            {!confirmingClear ? (
              <button
                type="button"
                onClick={() => setConfirmingClear(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8D4C8] bg-white px-3.5 py-2 text-xs font-medium text-[#526059] transition-colors hover:border-[#DC2626]/40 hover:text-[#B91C1C] dark:border-[#2A3A33] dark:bg-[#131C19] dark:text-[#9CAEA6] whitespace-nowrap cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>ব্যক্তিগত দক্ষতা রিসেট</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClearLocalMastery();
                    setConfirmingClear(false);
                  }}
                  className="rounded-lg bg-[#DC2626] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#B91C1C] whitespace-nowrap cursor-pointer"
                >
                  {t.confirmClear}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingClear(false)}
                  className="rounded-lg border border-[#D8D4C8] px-3 py-2 text-xs font-medium text-[#526059] dark:border-[#2A3A33] dark:text-[#9CAEA6] whitespace-nowrap cursor-pointer"
                >
                  {t.cancelBtn}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Gmail Verification Notice Banner */}
      <div
        className={`mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3.5 text-xs ${
          currentUser?.emailVerified
            ? 'border-[#059669]/30 bg-[#ECFDF5] text-[#065F46] dark:border-[#10B981]/30 dark:bg-[#0E2920] dark:text-[#A7F3D0]'
            : 'border-[#B88933]/35 bg-[#FEFCE8] text-[#713F12] dark:border-[#B88933]/35 dark:bg-[#231D0F] dark:text-[#FDE68A]'
        }`}
      >
        {currentUser?.emailVerified ? (
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#059669] dark:text-[#34D399]" aria-hidden="true" />
            <span>
              লগইনকৃত জিমেইল: <strong>{currentUser.email}</strong> — পেশাদার কুইজ খেললেই আপনার নাম ও স্কোর এখানে যুক্ত হবে।
            </span>
          </div>
        ) : (
          <>
            <p className="font-medium">
              লিডারবোর্ডে আপনার নাম উঠাতে চাইলে জিমেইল অ্যাকাউন্ট দিয়ে লগইন করে পেশাদার কুইজ খেলুন।
            </p>
            <button
              type="button"
              onClick={onSignIn}
              disabled={authBusy}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#14533C] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0F422F] dark:bg-[#10B981] dark:text-[#081C15] whitespace-nowrap cursor-pointer"
            >
              <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
              <span>জিমেইল দিয়ে লগইন</span>
            </button>
          </>
        )}
      </div>

      {/* 1st, 2nd, 3rd Rewards Podium */}
      <div className="-mt-6">
        <RewardsPodium language={language} rewards={rewards} topEntries={entries.slice(0, 3)} />
      </div>

      {/* Domain Mastery Grid */}
      <section className="mt-10">
        <h2 className="text-base font-semibold text-[#17201C] dark:text-[#EDF2EF]">
          {t.masteryHeading}
        </h2>
        <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {activeCategories.map((cat) => {
            const stat = mastery[cat.id] ?? { answered: 0, correct: 0 };
            const pct = stat.answered > 0 ? Math.round((stat.correct / stat.answered) * 100) : 0;
            return (
              <div
                key={cat.id}
                className="rounded-xl border border-[#E4E1D8] bg-white p-4 dark:border-[#23312B] dark:bg-[#131C19]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#17201C] dark:text-[#EDF2EF]">
                    {cat[language].name}
                  </span>
                  <span className="font-mono-num text-xs font-semibold text-[#14533C] dark:text-[#6EE7B7]">
                    {pct}%
                  </span>
                </div>
                <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#ECE9E0] dark:bg-[#1F2C26]">
                  <div
                    className="h-full bg-[#14533C] transition-[width] duration-300 dark:bg-[#10B981]"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <p className="mt-2 font-mono-num text-xs text-[#526059] dark:text-[#9CAEA6]">
                  {stat.correct} / {stat.answered} সঠিক উত্তর
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Top Recorded Scores Table */}
      <section className="mt-10">
        <h2 className="text-base font-semibold text-[#17201C] dark:text-[#EDF2EF]">
          {t.topScoresHeading}
        </h2>

        {entries.length === 0 ? (
          <div className="mt-3 rounded-xl border border-[#E4E1D8] bg-white p-8 text-center text-sm text-[#526059] dark:border-[#23312B] dark:bg-[#131C19] dark:text-[#9CAEA6]">
            <Trophy className="mx-auto mb-2 h-8 w-8 text-[#B88933]" aria-hidden="true" />
            <p>{t.noScoresYet}</p>
          </div>
        ) : (
          <div className="mt-3 overflow-x-auto rounded-xl border border-[#E4E1D8] bg-white dark:border-[#23312B] dark:bg-[#131C19]">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E4E1D8] bg-[#FAF9F6] text-xs font-semibold text-[#526059] dark:border-[#23312B] dark:bg-[#0E1513] dark:text-[#9CAEA6]">
                  <th className="px-4 py-3">#</th>
                  <th className="px-4 py-3">{t.nameLabel}</th>
                  <th className="px-4 py-3">{t.institutionLabel}</th>
                  <th className="px-4 py-3">{t.categoryLabel}</th>
                  <th className="px-4 py-3 text-right">{t.accuracyLabel}</th>
                  <th className="px-4 py-3 text-right">{t.scoreLabel}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEECE5] dark:divide-[#1E2A25]">
                {entries.slice(0, 20).map((entry, idx) => {
                  const catName =
                    entry.categoryId === 'all'
                      ? t.allCategories
                      : categories.find((c) => c.id === entry.categoryId)?.[language].name ??
                        entry.categoryId;
                  return (
                    <tr
                      key={entry.id}
                      className="hover:bg-[#FAF9F6] dark:hover:bg-[#17221E]"
                    >
                      <td className="px-4 py-3 font-mono-num text-xs font-semibold text-[#526059] dark:text-[#9CAEA6]">
                        {String(idx + 1).padStart(2, '0')}
                      </td>
                      <td className="px-4 py-3 font-medium text-[#17201C] dark:text-[#EDF2EF]">
                        {entry.name}
                      </td>
                      <td className="px-4 py-3 text-[#526059] dark:text-[#9CAEA6]">
                        {entry.institution || '—'}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#526059] dark:text-[#9CAEA6]">
                        {catName}
                      </td>
                      <td className="px-4 py-3 text-right font-mono-num text-[#37433E] dark:text-[#C5D1CC]">
                        {entry.accuracy}%
                      </td>
                      <td className="px-4 py-3 text-right font-mono-num font-semibold text-[#14533C] dark:text-[#6EE7B7]">
                        {entry.score}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
