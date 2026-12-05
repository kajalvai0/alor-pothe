import { useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  EyeOff,
  FileDown,
  Layers,
  Loader2,
  Search,
} from 'lucide-react';
import {
  CategoryId,
  CategoryMeta,
  Difficulty,
  Language,
  LibraryBook,
  QuizQuestion,
} from '../types';
import { DIFFICULTY_LABELS, UI_TEXT } from '../data/translations';
import { downloadBookAsPdf } from '../utils/pdfBook';

const STUDY_IMAGE = '/src/assets/images/scholar_compass_stilllife_1796080748392.jpg';

interface StudyLibraryProps {
  language: Language;
  categories: CategoryMeta[];
  questions: QuizQuestion[];
  books: LibraryBook[];
  initialCategory?: CategoryId | 'all';
}

export function StudyLibrary({
  language,
  categories,
  questions,
  books,
  initialCategory = 'all',
}: StudyLibraryProps) {
  const t = UI_TEXT[language];
  const diffLabels = DIFFICULTY_LABELS[language];

  const activeCategories = categories.filter((c) => c.active !== false);
  const activeQuestions = questions.filter((q) => q.active !== false);
  const activeBooks = books.filter((b) => b.active !== false);

  const [categoryFilter, setCategoryFilter] = useState<CategoryId | 'all'>(initialCategory);
  const [difficultyFilter, setDifficultyFilter] = useState<Difficulty | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'flashcard' | 'list'>('flashcard');
  const [cardIndex, setCardIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const [failedCovers, setFailedCovers] = useState<Record<string, boolean>>({});
  const [downloadingBookId, setDownloadingBookId] = useState<string | null>(null);
  const [downloadedBookId, setDownloadedBookId] = useState<string | null>(null);
  const [pdfError, setPdfError] = useState<string | null>(null);

  const filteredBooks = useMemo(() => {
    const qLower = searchQuery.trim().toLowerCase();
    return activeBooks.filter((b) => {
      if (categoryFilter !== 'all' && b.categoryId !== categoryFilter) return false;
      if (!qLower) return true;
      const haystack = `${b.title} ${b.author} ${b.summary}`.toLowerCase();
      return haystack.includes(qLower);
    });
  }, [activeBooks, categoryFilter, searchQuery]);

  const filteredQuestions = useMemo(() => {
    const qLower = searchQuery.trim().toLowerCase();
    return activeQuestions.filter((q) => {
      if (categoryFilter !== 'all' && q.categoryId !== categoryFilter) return false;
      if (difficultyFilter !== 'all' && q.difficulty !== difficultyFilter) return false;
      if (!qLower) return true;
      const haystack = [
        q.bn.question,
        q.bn.explanation,
        q.bn.reference,
        q.en.question,
        q.en.explanation,
        q.en.reference,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(qLower);
    });
  }, [activeQuestions, categoryFilter, difficultyFilter, searchQuery]);

  const safeIndex =
    filteredQuestions.length > 0 ? Math.min(cardIndex, filteredQuestions.length - 1) : 0;
  const currentCard = filteredQuestions[safeIndex];

  const handleCategoryChange = (cat: CategoryId | 'all') => {
    setCategoryFilter(cat);
    setCardIndex(0);
    setRevealed(false);
  };

  const handleDifficultyChange = (diff: Difficulty | 'all') => {
    setDifficultyFilter(diff);
    setCardIndex(0);
    setRevealed(false);
  };

  const handleDownloadBookPdf = async (book: LibraryBook) => {
    if (downloadingBookId) return;
    setPdfError(null);
    setDownloadingBookId(book.id);
    const catName =
      activeCategories.find((c) => c.id === book.categoryId)?.[language].name ??
      book.categoryId;

    try {
      await downloadBookAsPdf(book, catName);
      setDownloadedBookId(book.id);
      window.setTimeout(() => {
        setDownloadedBookId((prev) => (prev === book.id ? null : prev));
      }, 3200);
    } catch (err) {
      setPdfError(
        err instanceof Error
          ? err.message
          : 'পিডিএফ ডাউনলোড করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।'
      );
    } finally {
      setDownloadingBookId(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-6">
      {/* Study Header Split */}
      <div className="grid grid-cols-1 gap-6 rounded-xl border border-[#E4E1D8] bg-white p-6 dark:border-[#23312B] dark:bg-[#131C19] lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-8">
          <h1 className="font-display text-2xl font-semibold text-[#17201C] dark:text-[#EDF2EF] sm:text-3xl">
            {t.studyTitle}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#4A5751] dark:text-[#A9B8B1]">
            বইয়ের প্রচ্ছদে ক্লিক করে সরাসরি পিডিএফ (PDF) ডাউনলোড করুন, অথবা সময়সীমা ছাড়াই ফ্ল্যাশকার্ড ও ব্যাখ্যাসমূহ অধ্যয়ন করুন।
          </p>

          {/* Controls */}
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A857F]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCardIndex(0);
                  setRevealed(false);
                }}
                placeholder="বই, লেখক বা প্রশ্ন খুঁজুন..."
                className="w-full rounded-lg border border-[#D8D4C8] bg-[#FAF9F6] py-2 pl-9 pr-3 text-sm text-[#17201C] placeholder-[#8A958F] focus:border-[#14533C] focus:outline-none dark:border-[#2A3A33] dark:bg-[#0D1311] dark:text-[#EDF2EF]"
              />
            </div>

            <div className="inline-flex rounded-lg bg-[#F1EFE9] p-1 dark:bg-[#0D1311]">
              <button
                type="button"
                onClick={() => setViewMode('flashcard')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  viewMode === 'flashcard'
                    ? 'bg-white text-[#14533C] shadow-xs dark:bg-[#1E2B26] dark:text-[#6EE7B7]'
                    : 'text-[#526059] dark:text-[#9CAEA6]'
                }`}
              >
                <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.viewFlashcard}</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  viewMode === 'list'
                    ? 'bg-white text-[#14533C] shadow-xs dark:bg-[#1E2B26] dark:text-[#6EE7B7]'
                    : 'text-[#526059] dark:text-[#9CAEA6]'
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.viewList}</span>
              </button>
            </div>
          </div>
        </div>

        <div className="overflow-hidden rounded-lg border border-[#E4E1D8] dark:border-[#23312B] lg:col-span-4">
          {!imgFailed ? (
            <img
              src={STUDY_IMAGE}
              alt="প্রাচীন জ্যোতির্বিজ্ঞান যন্ত্র ও পাণ্ডুলিপি"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-44 w-full object-cover"
            />
          ) : (
            <div className="flex h-44 items-center justify-center bg-[#14533C] text-white">
              <BookOpen className="h-10 w-10" aria-hidden="true" />
            </div>
          )}
        </div>
      </div>

      {/* Category & Difficulty Filter Bar */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => handleCategoryChange('all')}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              categoryFilter === 'all'
                ? 'bg-[#14533C] text-white dark:bg-[#10B981] dark:text-[#081C15]'
                : 'border border-[#E4E1D8] bg-white text-[#526059] hover:text-[#17201C] dark:border-[#23312B] dark:bg-[#131C19] dark:text-[#9CAEA6]'
            }`}
          >
            {t.allCategories}
          </button>
          {activeCategories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleCategoryChange(cat.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                categoryFilter === cat.id
                  ? 'bg-[#14533C] text-white dark:bg-[#10B981] dark:text-[#081C15]'
                  : 'border border-[#E4E1D8] bg-white text-[#526059] hover:text-[#17201C] dark:border-[#23312B] dark:bg-[#131C19] dark:text-[#9CAEA6]'
              }`}
            >
              {cat[language].name}
            </button>
          ))}
        </div>

        <select
          aria-label={t.difficultyLabel}
          value={difficultyFilter}
          onChange={(e) => handleDifficultyChange(e.target.value as Difficulty | 'all')}
          className="rounded-lg border border-[#D8D4C8] bg-white px-3 py-1.5 text-xs font-medium text-[#17201C] dark:border-[#2A3A33] dark:bg-[#131C19] dark:text-[#EDF2EF]"
        >
          {(['all', 'beginner', 'intermediate', 'scholar'] as const).map((d) => (
            <option key={d} value={d}>
              {diffLabels[d]}
            </option>
          ))}
        </select>
      </div>

      {/* SECTION 1: DOWNLOADABLE PDF BOOKS & COVERS */}
      <section className="mt-7">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#17201C] dark:text-[#EDF2EF]">
              ডিজিটাল বই ও পিডিএফ গ্রন্থাগার
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[#526059] dark:text-[#9CAEA6]">
              যেকোনো বইয়ের প্রচ্ছদে ক্লিক করলেই উক্ত বইয়ের পিডিএফ (PDF) ফাইল স্বয়ংক্রিয়ভাবে আপনার ডিভাইসে ডাউনলোড হয়ে যাবে।
            </p>
          </div>
          <span className="font-mono-num text-xs font-semibold text-[#14533C] dark:text-[#6EE7B7]">
            মোট বই: {filteredBooks.length}টি
          </span>
        </div>

        {pdfError && (
          <div className="mt-3 rounded-lg border border-[#DC2626]/30 bg-[#FEF2F2] px-4 py-2.5 text-xs text-[#991B1B] dark:bg-[#2A1215] dark:text-[#FCA5A5]">
            {pdfError}
          </div>
        )}

        {filteredBooks.length === 0 ? (
          <div className="mt-4 rounded-xl border border-[#E4E1D8] bg-white p-6 text-center text-xs text-[#526059] dark:border-[#23312B] dark:bg-[#131C19] dark:text-[#9CAEA6]">
            এই বিভাগে এখনো কোনো বই যুক্ত করা হয়নি।
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {filteredBooks.map((book) => {
              const catName =
                activeCategories.find((c) => c.id === book.categoryId)?.[language].name ??
                book.categoryId;
              const isBusy = downloadingBookId === book.id;
              const isDone = downloadedBookId === book.id;
              const coverBroken = Boolean(failedCovers[book.id]);

              return (
                <article
                  key={book.id}
                  className="group flex flex-col justify-between overflow-hidden rounded-xl border border-[#E4E1D8] bg-white transition-shadow hover:shadow-md dark:border-[#23312B] dark:bg-[#131C19]"
                >
                  <div>
                    {/* Clickable 3:4 Book Cover -> Immediate PDF Auto-Download */}
                    <button
                      type="button"
                      onClick={() => handleDownloadBookPdf(book)}
                      disabled={Boolean(downloadingBookId)}
                      title={`${book.title} — PDF ডাউনলোড করতে ক্লিক করুন`}
                      className="relative block aspect-[3/4] w-full overflow-hidden bg-[#14533C] text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#C9A227]"
                    >
                      {!coverBroken && book.coverUrl ? (
                        <img
                          src={book.coverUrl}
                          alt={`${book.title} বইয়ের প্রচ্ছদ`}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedCovers((prev) => ({ ...prev, [book.id]: true }))
                          }
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      ) : (
                        <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#14533C] to-[#0B2E22] p-5 text-center text-white">
                          <BookOpen className="mb-3 h-10 w-10 text-[#E5C158]" aria-hidden="true" />
                          <span className="font-display text-base font-semibold leading-snug">
                            {book.title}
                          </span>
                        </div>
                      )}

                      {/* Bottom gradient caption overlay on cover */}
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/45 to-transparent p-3.5 text-white">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#FDE68A]">
                          {isBusy ? (
                            <>
                              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                              <span>পিডিএফ তৈরি হচ্ছে...</span>
                            </>
                          ) : isDone ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-[#6EE7B7]" aria-hidden="true" />
                              <span className="text-[#6EE7B7]">PDF ডাউনলোড সম্পন্ন</span>
                            </>
                          ) : (
                            <>
                              <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>প্রচ্ছদে ক্লিক করে PDF ডাউনলোড</span>
                            </>
                          )}
                        </span>
                      </div>
                    </button>

                    <div className="p-4">
                      <p className="text-[11px] font-semibold text-[#14533C] dark:text-[#6EE7B7]">
                        {catName}
                      </p>
                      <h3 className="font-display mt-1 text-base font-semibold leading-snug text-[#17201C] dark:text-[#EDF2EF]">
                        {book.title}
                      </h3>
                      <p className="mt-1 text-xs font-medium text-[#526059] dark:text-[#9CAEA6]">
                        {book.author}
                      </p>
                      <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#4A5751] dark:text-[#A9B8B1]">
                        {book.summary}
                      </p>
                    </div>
                  </div>

                  <div className="border-t border-[#EEECE5] px-4 py-3 dark:border-[#1E2A25]">
                    <button
                      type="button"
                      onClick={() => handleDownloadBookPdf(book)}
                      disabled={Boolean(downloadingBookId)}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#14533C] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0F422F] dark:bg-[#10B981] dark:text-[#081C15] dark:hover:bg-[#34D399] cursor-pointer disabled:opacity-60"
                    >
                      {isBusy ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                          <span>ডাউনলোড হচ্ছে...</span>
                        </>
                      ) : isDone ? (
                        <>
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>ডাউনলোড হয়েছে (.pdf)</span>
                        </>
                      ) : (
                        <>
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>PDF ডাউনলোড করুন</span>
                        </>
                      )}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* SECTION 2: INTERACTIVE FLASHCARDS / QUESTION BANK STUDY */}
      <section className="mt-10 border-t border-[#E4E1D8] pt-8 dark:border-[#1E2A25]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#17201C] dark:text-[#EDF2EF]">
              ফ্ল্যাশকার্ড ও প্রশ্নোত্তর অনুশীলন
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[#526059] dark:text-[#9CAEA6]">
              সময়সীমা ছাড়াই প্রতিটি প্রশ্নের উত্তর, ব্যাখ্যা ও মূল সূত্র যাচাই করুন।
            </p>
          </div>
        </div>

        {/* Empty State */}
        {filteredQuestions.length === 0 ? (
          <div className="mt-6 rounded-xl border border-[#E4E1D8] bg-white p-10 text-center text-sm text-[#526059] dark:border-[#23312B] dark:bg-[#131C19] dark:text-[#9CAEA6]">
            {t.noMatches}
          </div>
        ) : viewMode === 'flashcard' && currentCard ? (
          /* Flashcard Interactive Stage */
          <div className="mx-auto mt-6 max-w-3xl">
            <div className="rounded-xl border border-[#E4E1D8] bg-white p-6 shadow-xs dark:border-[#23312B] dark:bg-[#131C19] sm:p-8">
              <div className="flex items-center justify-between text-xs text-[#526059] dark:text-[#9CAEA6]">
                <span>
                  {activeCategories.find((c) => c.id === currentCard.categoryId)?.[language]
                    .name ?? currentCard.categoryId}{' '}
                  · {diffLabels[currentCard.difficulty]}
                </span>
                <span className="font-mono-num font-semibold">
                  {safeIndex + 1} / {filteredQuestions.length}
                </span>
              </div>

              <h3 className="font-display mt-4 text-xl font-semibold leading-snug text-[#17201C] dark:text-[#EDF2EF] sm:text-2xl">
                {currentCard[language].question}
              </h3>

              <p className="mt-3 text-sm text-[#526059] dark:text-[#9CAEA6]">
                {currentCard[language].hint}
              </p>

              <div className="mt-6">
                <button
                  type="button"
                  onClick={() => setRevealed((r) => !r)}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#14533C] px-4 py-2 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-[#0F422F] dark:bg-[#10B981] dark:text-[#081C15] whitespace-nowrap cursor-pointer"
                >
                  {revealed ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  <span>{revealed ? t.hideAnswer : t.revealAnswer}</span>
                </button>
              </div>

              {revealed && (
                <div className="mt-5 rounded-xl border border-[#E4E1D8] bg-[#F8F7F4] p-5 dark:border-[#23312B] dark:bg-[#0D1311]">
                  <p className="text-base font-semibold text-[#14533C] dark:text-[#6EE7B7]">
                    {currentCard[language].options[currentCard.correctIndex]}
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-[#37433E] dark:text-[#C5D1CC]">
                    {currentCard[language].explanation}
                  </p>
                  <p className="mt-2 text-xs text-[#526059] dark:text-[#9CAEA6]">
                    {t.sourceLabel} {currentCard[language].reference}
                  </p>
                </div>
              )}

              <div className="mt-6 flex items-center justify-between border-t border-[#EEECE5] pt-4 dark:border-[#1E2A25]">
                <button
                  type="button"
                  onClick={() => {
                    setCardIndex(
                      (prev) => (prev - 1 + filteredQuestions.length) % filteredQuestions.length
                    );
                    setRevealed(false);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8D4C8] px-3.5 py-2 text-xs font-medium text-[#37433E] hover:bg-[#F1EFE9] dark:border-[#2A3A33] dark:text-[#C5D1CC] dark:hover:bg-[#1C2824] whitespace-nowrap cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  <span>{t.prevCard}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setCardIndex((prev) => (prev + 1) % filteredQuestions.length);
                    setRevealed(false);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8D4C8] px-3.5 py-2 text-xs font-medium text-[#37433E] hover:bg-[#F1EFE9] dark:border-[#2A3A33] dark:text-[#C5D1CC] dark:hover:bg-[#1C2824] whitespace-nowrap cursor-pointer"
                >
                  <span>{t.nextCard}</span>
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* Reading List Mode */
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
            {filteredQuestions.map((q, idx) => {
              const loc = q[language];
              const catName =
                activeCategories.find((c) => c.id === q.categoryId)?.[language].name ??
                q.categoryId;
              return (
                <article
                  key={q.id}
                  className="rounded-xl border border-[#E4E1D8] bg-white p-5 dark:border-[#23312B] dark:bg-[#131C19]"
                >
                  <p className="text-xs text-[#526059] dark:text-[#9CAEA6]">
                    <span className="font-mono-num font-semibold">
                      {String(idx + 1).padStart(2, '0')}
                    </span>{' '}
                    · {catName} · {diffLabels[q.difficulty]}
                  </p>
                  <h3 className="mt-2 text-base font-semibold text-[#17201C] dark:text-[#EDF2EF]">
                    {loc.question}
                  </h3>
                  <p className="mt-2 text-sm font-semibold text-[#14533C] dark:text-[#6EE7B7]">
                    {loc.options[q.correctIndex]}
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#4A5751] dark:text-[#A9B8B1]">
                    {loc.explanation}
                  </p>
                  <p className="mt-2 text-xs text-[#6B7771] dark:text-[#7E9088]">
                    {t.sourceLabel} {loc.reference}
                  </p>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
