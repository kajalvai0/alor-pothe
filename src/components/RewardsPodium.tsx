import { Award, Medal, Trophy } from 'lucide-react';
import { Language, LeaderboardEntry, RewardTier } from '../types';

interface RewardsPodiumProps {
  language: Language;
  rewards: [RewardTier, RewardTier, RewardTier];
  topEntries: LeaderboardEntry[];
  onOpenLeaderboard?: () => void;
}

export function RewardsPodium({
  language,
  rewards,
  topEntries,
  onOpenLeaderboard,
}: RewardsPodiumProps) {
  const rankIcons = [
    <Trophy key={1} className="h-5 w-5 text-[#B88933] dark:text-[#FBBF24]" aria-hidden="true" />,
    <Medal key={2} className="h-5 w-5 text-[#64748B] dark:text-[#CBD5E1]" aria-hidden="true" />,
    <Award key={3} className="h-5 w-5 text-[#9A5B25] dark:text-[#FDBA74]" aria-hidden="true" />,
  ];

  return (
    <section className="mt-12">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#17201C] dark:text-[#EDF2EF]">
            সর্বোচ্চ উত্তরদাতাদের জন্য উপহার ও শীর্ষ ৩
          </h2>
          <p className="mt-1 text-sm text-[#526059] dark:text-[#9CAEA6]">
            প্রথম, দ্বিতীয় ও তৃতীয় স্থান অর্জনকারীদের নির্ধারিত সম্মাননা ও বর্তমান শীর্ষ তালিকা।
          </p>
        </div>

        {onOpenLeaderboard && (
          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="self-start text-xs font-semibold text-[#14533C] underline-offset-4 hover:underline dark:text-[#6EE7B7] whitespace-nowrap cursor-pointer sm:self-auto"
          >
            পূর্ণ লিডারবোর্ড দেখুন →
          </button>
        )}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
        {rewards.map((tier, idx) => {
          const winner = topEntries[idx];
          const title = tier.titleBn;
          const prize = tier.prizeBn;
          const desc = tier.descBn;

          return (
            <div
              key={tier.rank}
              className="flex flex-col justify-between rounded-xl border border-[#E4E1D8] bg-white p-5 dark:border-[#23312B] dark:bg-[#131C19]"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#17201C] dark:text-[#EDF2EF]">
                    {rankIcons[idx]}
                    <span>{title}</span>
                  </span>
                  <span className="font-mono-num text-xs font-semibold text-[#526059] dark:text-[#9CAEA6]">
                    #{tier.rank}
                  </span>
                </div>

                <h3 className="mt-3 text-base font-semibold text-[#14533C] dark:text-[#6EE7B7]">
                  {prize}
                </h3>
                {desc && (
                  <p className="mt-1.5 text-sm leading-relaxed text-[#4A5751] dark:text-[#A9B8B1]">
                    {desc}
                  </p>
                )}
              </div>

              <div className="mt-5 border-t border-[#EEECE5] pt-3.5 dark:border-[#1E2A25]">
                {winner ? (
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#17201C] dark:text-[#EDF2EF]">
                        {winner.name}
                      </p>
                      <p className="truncate text-xs text-[#526059] dark:text-[#9CAEA6]">
                        {winner.institution || 'বিশ্ব নাগরিক'}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono-num text-sm font-bold text-[#14533C] dark:text-[#6EE7B7]">
                        {winner.score}
                      </p>
                      <p className="font-mono-num text-[11px] text-[#526059] dark:text-[#9CAEA6]">
                        {winner.accuracy}%
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-[#7A857F] dark:text-[#6E8078]">
                    এই স্থানের জন্য এখনো কোনো স্কোর নেই
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
