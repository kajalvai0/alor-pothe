import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  HelpCircle,
  Pause,
  Play,
  Sparkles,
  XCircle,
  ArrowRight,
  Flag,
} from 'lucide-react';
import { AnsweredRecord, CategoryMeta, Language, QuizMode, QuizQuestion } from '../types';
import { DIFFICULTY_LABELS, UI_TEXT } from '../data/translations';
import { playCorrectChime, playIncorrectTone } from '../utils/sound';

interface QuizStageProps {
  language: Language;
  categories: CategoryMeta[];
  questions: QuizQuestion[];
  mode: QuizMode;
  soundEnabled: boolean;
  onComplete: (records: AnsweredRecord[], finalScore: number, bestStreak: number) => void;
}

const QUESTION_SECONDS = 30;

export function QuizStage({
  language,
  categories,
  questions,
  mode,
  soundEnabled,
  onComplete,
}: QuizStageProps) {
  const t = UI_TEXT[language];
  const diffLabels = DIFFICULTY_LABELS[language];

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isRevealed, setIsRevealed] = useState(false);
  const [timeLeft, setTimeLeft] = useState(QUESTION_SECONDS);
  const [isPaused, setIsPaused] = useState(false);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [eliminatedIndices, setEliminatedIndices] = useState<number[]>([]);
  const [fiftyRemaining, setFiftyRemaining] = useState(2);
  const [records, setRecords] = useState<AnsweredRecord[]>([]);

  const currentQuestion = questions[currentIndex];
  const level = Math.floor(score / 50) + 1;
  const progressPercent = ((currentIndex + (isRevealed ? 1 : 0)) / questions.length) * 100;

  const submitAnswer = useCallback(
    (chosenIndex: number) => {
      if (isRevealed || !currentQuestion) return;

      const isCorrect = chosenIndex === currentQuestion.correctIndex;
      const elapsed = mode === 'timed' ? QUESTION_SECONDS - timeLeft : 0;

      // Scoring: 10 base points + up to 5 speed/streak bonus if not using hint
      let gained = 0;
      if (isCorrect) {
        const streakBonus = streak >= 2 ? 2 : 0;
        const speedBonus = mode === 'timed' && timeLeft >= 20 ? 3 : 0;
        gained = 10 + streakBonus + speedBonus;
        playCorrectChime(soundEnabled);
      } else {
        playIncorrectTone(soundEnabled);
      }

      const nextStreak = isCorrect ? streak + 1 : 0;
      setSelectedOption(chosenIndex);
      setIsRevealed(true);
      setScore((prev) => prev + gained);
      setStreak(nextStreak);
      setBestStreak((prev) => Math.max(prev, nextStreak));

      const entry: AnsweredRecord = {
        question: currentQuestion,
        selectedIndex: chosenIndex,
        isCorrect,
        timeSpentSeconds: elapsed,
        usedHint: showHint,
      };
      setRecords((prev) => [...prev, entry]);
    },
    [currentQuestion, isRevealed, mode, showHint, soundEnabled, streak, timeLeft]
  );

  // Countdown Timer for Timed Mode
  useEffect(() => {
    if (mode !== 'timed' || isRevealed || isPaused) return;
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [mode, isRevealed, isPaused, currentIndex]);

  // Trigger timeout answer when timeLeft hits 0
  useEffect(() => {
    if (mode === 'timed' && timeLeft === 0 && !isRevealed) {
      submitAnswer(-1);
    }
  }, [mode, timeLeft, isRevealed, submitAnswer]);

  const handleNext = useCallback(() => {
    if (currentIndex + 1 >= questions.length) {
      onComplete(records, score, bestStreak);
      return;
    }
    setCurrentIndex((prev) => prev + 1);
    setSelectedOption(null);
    setIsRevealed(false);
    setTimeLeft(QUESTION_SECONDS);
    setIsPaused(false);
    setShowHint(false);
    setEliminatedIndices([]);
  }, [bestStreak, currentIndex, onComplete, questions.length, records, score]);

  // Keyboard shortcuts: 1-4 to pick options, Enter to advance
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isPaused) return;
      if (!isRevealed && ['1', '2', '3', '4'].includes(e.key)) {
        const idx = Number(e.key) - 1;
        if (!eliminatedIndices.includes(idx)) {
          submitAnswer(idx);
        }
      } else if (isRevealed && e.key === 'Enter') {
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [eliminatedIndices, handleNext, isPaused, isRevealed, submitAnswer]);

  const handleFiftyFifty = () => {
    if (fiftyRemaining <= 0 || isRevealed || eliminatedIndices.length > 0 || !currentQuestion) return;
    const wrongIndices = [0, 1, 2, 3].filter((i) => i !== currentQuestion.correctIndex);
    // Deterministically shuffle wrong indices
    const shuffled = [...wrongIndices].sort(() => Math.random() - 0.5);
    setEliminatedIndices(shuffled.slice(0, 2));
    setFiftyRemaining((prev) => prev - 1);
  };

  const handleFinishEarly = () => {
    onComplete(records, score, bestStreak);
  };

  if (!currentQuestion) return null;

  const localized = currentQuestion[language];
  const categoryName =
    categories.find((c) => c.id === currentQuestion.categoryId)?.[language].name ??
    currentQuestion.categoryId;

  return (
    <div className="mx-auto max-w-4xl px-4 pb-16 pt-6 sm:px-6">
      {/* Top Workspace Telemetry Strip */}
      <div className="rounded-xl border border-[#E4E1D8] bg-white p-4 dark:border-[#23312B] dark:bg-[#131C19] sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4 sm:gap-6">
            <div>
              <p className="text-[11px] font-medium text-[#526059] dark:text-[#9CAEA6]">
                {t.questionLabel}
              </p>
              <p className="font-mono-num text-base font-semibold text-[#17201C] dark:text-[#EDF2EF]">
                {currentIndex + 1} / {questions.length}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-[#526059] dark:text-[#9CAEA6]">
                {t.scoreLabel}
              </p>
              <p className="font-mono-num text-base font-semibold text-[#14533C] dark:text-[#6EE7B7]">
                {score}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-[#526059] dark:text-[#9CAEA6]">
                {t.streakLabel}
              </p>
              <p className="font-mono-num text-base font-semibold text-[#17201C] dark:text-[#EDF2EF]">
                {streak}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-[#526059] dark:text-[#9CAEA6]">
                {t.levelLabel}
              </p>
              <p className="font-mono-num text-base font-semibold text-[#17201C] dark:text-[#EDF2EF]">
                {level}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {mode === 'timed' ? (
              <>
                <div
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono-num text-sm font-semibold ${
                    timeLeft <= 8
                      ? 'border-[#DC2626]/40 bg-[#FEF2F2] text-[#B91C1C] dark:border-[#EF4444]/40 dark:bg-[#2A1215] dark:text-[#FCA5A5]'
                      : 'border-[#E4E1D8] bg-[#F8F7F4] text-[#17201C] dark:border-[#2A3A33] dark:bg-[#0D1311] dark:text-[#EDF2EF]'
                  }`}
                >
                  <Clock className="h-4 w-4" aria-hidden="true" />
                  <span>{timeLeft}সে.</span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsPaused((p) => !p)}
                  disabled={isRevealed}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8D4C8] px-3 py-1.5 text-xs font-medium text-[#37433E] transition-colors hover:bg-[#F1EFE9] disabled:opacity-40 dark:border-[#2A3A33] dark:text-[#C5D1CC] dark:hover:bg-[#1C2824] whitespace-nowrap cursor-pointer"
                >
                  {isPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                  <span>{isPaused ? t.resumeBtn : t.pauseBtn}</span>
                </button>
              </>
            ) : (
              <span className="text-xs font-medium text-[#526059] dark:text-[#9CAEA6]">
                {t.relaxedBadge}
              </span>
            )}

            <button
              type="button"
              onClick={handleFinishEarly}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8D4C8] px-3 py-1.5 text-xs font-medium text-[#526059] transition-colors hover:text-[#17201C] hover:bg-[#F1EFE9] dark:border-[#2A3A33] dark:text-[#9CAEA6] dark:hover:bg-[#1C2824] whitespace-nowrap cursor-pointer"
            >
              <Flag className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.endEarlyBtn}</span>
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div
          className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-[#ECE9E0] dark:bg-[#1F2C26]"
          role="progressbar"
          aria-valuenow={Math.round(progressPercent)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full bg-[#14533C] transition-[width] duration-300 dark:bg-[#10B981]"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Main Question Surface */}
      <div className="mt-6 rounded-xl border border-[#E4E1D8] bg-white p-6 shadow-xs dark:border-[#23312B] dark:bg-[#131C19] sm:p-8">
        {/* Clean unboxed metadata */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#526059] dark:text-[#9CAEA6]">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-[#14533C] dark:text-[#6EE7B7]">{categoryName}</span>
            <span aria-hidden="true">·</span>
            <span>{diffLabels[currentQuestion.difficulty]}</span>
          </div>

          {/* Learning Aids */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowHint(true)}
              disabled={showHint || isRevealed}
              className="inline-flex items-center gap-1 rounded-md border border-[#D8D4C8] px-2.5 py-1 text-xs font-medium text-[#37433E] transition-colors hover:bg-[#F1EFE9] disabled:opacity-45 dark:border-[#2A3A33] dark:text-[#C5D1CC] dark:hover:bg-[#1C2824] whitespace-nowrap cursor-pointer"
            >
              <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.hintBtn}</span>
            </button>
            <button
              type="button"
              onClick={handleFiftyFifty}
              disabled={fiftyRemaining <= 0 || isRevealed || eliminatedIndices.length > 0}
              className="inline-flex items-center gap-1 rounded-md border border-[#D8D4C8] px-2.5 py-1 text-xs font-medium text-[#37433E] transition-colors hover:bg-[#F1EFE9] disabled:opacity-45 dark:border-[#2A3A33] dark:text-[#C5D1CC] dark:hover:bg-[#1C2824] whitespace-nowrap cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {t.fiftyBtn} ({fiftyRemaining} {t.fiftyLeft})
              </span>
            </button>
          </div>
        </div>

        {/* Question Text */}
        <h2 className="font-display mt-4 text-xl font-semibold leading-snug text-[#17201C] dark:text-[#EDF2EF] sm:text-2xl [text-wrap:balance]">
          {localized.question}
        </h2>

        {/* Optional Hint Box */}
        {showHint && !isRevealed && (
          <div className="mt-4 rounded-lg border border-[#D4AF37]/40 bg-[#FEFCE8] px-4 py-3 text-sm text-[#713F12] dark:border-[#B88933]/40 dark:bg-[#231D0F] dark:text-[#FDE68A]">
            {localized.hint}
          </div>
        )}

        {/* Options Grid */}
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {localized.options.map((optionText, idx) => {
            const isEliminated = eliminatedIndices.includes(idx);
            const isCorrectOpt = idx === currentQuestion.correctIndex;
            const isChosenOpt = idx === selectedOption;

            let stateClasses =
              'border-[#D8D4C8] bg-[#FAF9F6] text-[#17201C] hover:border-[#14533C] hover:bg-[#F1EFE9] dark:border-[#2A3A33] dark:bg-[#0D1311] dark:text-[#EDF2EF] dark:hover:border-[#6EE7B7] dark:hover:bg-[#18231E]';

            if (isEliminated && !isRevealed) {
              stateClasses =
                'border-[#E8E5DC] bg-[#F5F4F0] text-[#9CA3AF] opacity-40 cursor-not-allowed dark:border-[#1D2823] dark:bg-[#0B100E] dark:text-[#4B5563]';
            } else if (isRevealed) {
              if (isCorrectOpt) {
                stateClasses =
                  'border-[#059669] bg-[#ECFDF5] text-[#064E3B] dark:border-[#10B981] dark:bg-[#0E2920] dark:text-[#A7F3D0]';
              } else if (isChosenOpt && !isCorrectOpt) {
                stateClasses =
                  'border-[#DC2626] bg-[#FEF2F2] text-[#7F1D1D] dark:border-[#EF4444] dark:bg-[#2A1215] dark:text-[#FECACA]';
              } else {
                stateClasses =
                  'border-[#E4E1D8] bg-[#FAF9F6] text-[#6B7280] opacity-65 dark:border-[#1E2A25] dark:bg-[#0D1311] dark:text-[#6B7280]';
              }
            }

            return (
              <button
                key={idx}
                type="button"
                disabled={isRevealed || isEliminated || isPaused}
                onClick={() => submitAnswer(idx)}
                className={`flex min-h-[56px] items-center justify-between gap-3 rounded-xl border px-4 py-3.5 text-left text-sm sm:text-base font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14533C] ${stateClasses}`}
              >
                <span className="flex items-center gap-3">
                  <span className="font-mono-num inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-current/20 text-xs font-semibold">
                    {idx + 1}
                  </span>
                  <span>{optionText}</span>
                </span>

                {isRevealed && isCorrectOpt && (
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-[#059669] dark:text-[#34D399]" aria-hidden="true" />
                )}
                {isRevealed && isChosenOpt && !isCorrectOpt && (
                  <XCircle className="h-5 w-5 shrink-0 text-[#DC2626] dark:text-[#F87171]" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>

        {/* Immediate Feedback & Explanation */}
        {isRevealed && (
          <div
            aria-live="polite"
            className="mt-6 rounded-xl border border-[#E4E1D8] bg-[#F8F7F4] p-5 dark:border-[#23312B] dark:bg-[#0E1513]"
          >
            <div className="flex items-center gap-2">
              {selectedOption === currentQuestion.correctIndex ? (
                <>
                  <CheckCircle2 className="h-5 w-5 text-[#059669] dark:text-[#34D399]" aria-hidden="true" />
                  <span className="text-sm font-semibold text-[#065F46] dark:text-[#6EE7B7]">
                    {t.correctStatus}
                  </span>
                </>
              ) : (
                <>
                  <XCircle className="h-5 w-5 text-[#DC2626] dark:text-[#F87171]" aria-hidden="true" />
                  <span className="text-sm font-semibold text-[#991B1B] dark:text-[#FCA5A5]">
                    {selectedOption === -1 ? t.timeoutStatus : t.wrongStatus}
                    {' — '}
                    {t.correctAnswerWas} {localized.options[currentQuestion.correctIndex]}
                  </span>
                </>
              )}
            </div>

            <p className="mt-2.5 text-sm leading-relaxed text-[#37433E] dark:text-[#C5D1CC]">
              {localized.explanation}
            </p>
            <p className="mt-2 text-xs text-[#526059] dark:text-[#9CAEA6]">
              <span className="font-semibold">{t.sourceLabel}</span> {localized.reference}
            </p>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-2 rounded-lg bg-[#14533C] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0F422F] dark:bg-[#10B981] dark:text-[#081C15] dark:hover:bg-[#34D399] whitespace-nowrap cursor-pointer"
              >
                <span>
                  {currentIndex + 1 >= questions.length ? t.finishQuizBtn : t.nextQuestionBtn}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        <p className="mt-5 text-xs text-[#6B7771] dark:text-[#7E9088]">{t.keyboardHint}</p>
      </div>
    </div>
  );
}
