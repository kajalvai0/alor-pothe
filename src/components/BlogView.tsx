import { useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  FileText,
  HelpCircle,
  LogIn,
  PenSquare,
  Play,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { BlogPost, CategoryId, CategoryMeta, Difficulty, QuizQuestion } from '../types';
import { AVAILABLE_MEDIA_ASSETS } from '../data/defaults';
import { generateQuizFromBlog, GeneratedQuizDraft } from '../utils/autoQuiz';
import { deleteBlogFromDb, publishBlogWithAutoQuizToDb } from '../services/firestoreService';

interface BlogViewProps {
  categories: CategoryMeta[];
  blogs: BlogPost[];
  questions: QuizQuestion[];
  currentUser: User | null;
  authBusy: boolean;
  onSignIn: () => Promise<boolean>;
  onPlayBlogCategory: (categoryId: CategoryId) => void;
}

export function BlogView({
  categories,
  blogs,
  questions,
  currentUser,
  authBusy,
  onSignIn,
  onPlayBlogCategory,
}: BlogViewProps) {
  const activeCategories = categories.filter((c) => c.active !== false);
  const activeBlogs = blogs.filter((b) => b.active !== false);

  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBlog, setSelectedBlog] = useState<BlogPost | null>(null);
  const [showComposer, setShowComposer] = useState(false);

  // Composer State
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState<string>(activeCategories[0]?.id || 'quran');
  const [difficulty, setDifficulty] = useState<Difficulty>('intermediate');
  const [reference, setReference] = useState('');
  const [coverUrl, setCoverUrl] = useState(AVAILABLE_MEDIA_ASSETS[0].url);
  const [content, setContent] = useState('');
  const [quizDraft, setQuizDraft] = useState<GeneratedQuizDraft | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [brokenCovers, setBrokenCovers] = useState<Record<string, boolean>>({});

  const filteredBlogs = useMemo(() => {
    const qLower = searchQuery.trim().toLowerCase();
    return activeBlogs.filter((b) => {
      if (categoryFilter !== 'all' && b.categoryId !== categoryFilter) return false;
      if (!qLower) return true;
      return `${b.title} ${b.excerpt} ${b.content} ${b.authorName}`.toLowerCase().includes(qLower);
    });
  }, [activeBlogs, categoryFilter, searchQuery]);

  const getCategoryName = (cid: string) =>
    activeCategories.find((c) => c.id === cid)?.bn.name ?? cid;

  const handleBuildAutoQuiz = () => {
    setStatusMsg(null);
    if (title.trim().length < 3 || content.trim().length < 10) {
      setStatusMsg({
        type: 'err',
        text: 'স্বয়ংক্রিয় কুইজ তৈরি করতে অনুগ্রহ করে আগে ব্লগের শিরোনাম ও মূল প্রবন্ধ লিখুন।',
      });
      return;
    }
    const generated = generateQuizFromBlog({
      title,
      categoryId,
      categoryName: getCategoryName(categoryId),
      content,
      reference,
      difficulty,
    });
    setQuizDraft(generated);
  };

  const handlePublishBlog = async () => {
    setStatusMsg(null);
    if (!currentUser?.emailVerified) {
      setStatusMsg({
        type: 'err',
        text: 'ব্লগ প্রকাশ ও কুইজ ভান্ডারে প্রশ্ন যুক্ত করতে আপনার জিমেইল দিয়ে লগইন করুন।',
      });
      return;
    }

    if (title.trim().length < 3 || content.trim().length < 10) {
      setStatusMsg({
        type: 'err',
        text: 'অনুগ্রহ করে কমপক্ষে ৩ অক্ষরের শিরোনাম এবং ১০ অক্ষরের মূল প্রবন্ধ লিখুন।',
      });
      return;
    }

    const readyQuiz =
      quizDraft ??
      generateQuizFromBlog({
        title,
        categoryId,
        categoryName: getCategoryName(categoryId),
        content,
        reference,
        difficulty,
      });

    setSubmitting(true);
    try {
      await publishBlogWithAutoQuizToDb({
        blog: {
          title,
          categoryId,
          excerpt: content.replace(/\s+/g, ' ').trim().slice(0, 220),
          content,
          reference,
          coverUrl,
          active: true,
        },
        quizDraft: {
          difficulty: readyQuiz.difficulty,
          correctIndex: readyQuiz.correctIndex,
          bn: readyQuiz.bn,
        },
      });
      setTitle('');
      setReference('');
      setContent('');
      setQuizDraft(null);
      setShowComposer(false);
      setStatusMsg({
        type: 'ok',
        text: 'ব্লগ সফলভাবে প্রকাশিত হয়েছে এবং এর তদানুযায়ী কুইজ প্রশ্ন স্বয়ংক্রিয়ভাবে কুইজ ভান্ডারে যুক্ত হয়েছে!',
      });
    } catch (err) {
      setStatusMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'ব্লগ প্রকাশ করা যায়নি।',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteBlog = async (blog: BlogPost) => {
    try {
      await deleteBlogFromDb(blog);
      if (selectedBlog?.id === blog.id) {
        setSelectedBlog(null);
      }
      setStatusMsg({ type: 'ok', text: 'ব্লগ ও সংযুক্ত অটো-কুইজ মুছে ফেলা হয়েছে।' });
    } catch (err) {
      setStatusMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'ব্লগ মুছতে সমস্যা হয়েছে।',
      });
    }
  };

  // Detailed Reader View
  if (selectedBlog) {
    const linkedQuestions = questions.filter(
      (q) =>
        q.blogId === selectedBlog.id ||
        selectedBlog.linkedQuestionIds?.includes(q.id)
    );
    const catName = getCategoryName(selectedBlog.categoryId);

    return (
      <div className="mx-auto max-w-4xl px-4 pb-16 pt-6 sm:px-6">
        <button
          type="button"
          onClick={() => setSelectedBlog(null)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8D4C8] bg-white px-3.5 py-2 text-xs font-medium text-[#37433E] hover:bg-[#F1EFE9] dark:border-[#2A3A33] dark:bg-[#131C19] dark:text-[#C5D1CC] cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>সকল ব্লগে ফিরে যান</span>
        </button>

        <article className="mt-5 overflow-hidden rounded-xl border border-[#E4E1D8] bg-white dark:border-[#23312B] dark:bg-[#131C19]">
          {selectedBlog.coverUrl && !brokenCovers[selectedBlog.id] && (
            <img
              src={selectedBlog.coverUrl}
              alt={selectedBlog.title}
              referrerPolicy="no-referrer"
              onError={() =>
                setBrokenCovers((prev) => ({ ...prev, [selectedBlog.id]: true }))
              }
              className="h-60 w-full object-cover sm:h-72"
            />
          )}

          <div className="p-6 sm:p-8">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#526059] dark:text-[#9CAEA6]">
              <span className="font-semibold text-[#14533C] dark:text-[#6EE7B7]">
                {catName}
              </span>
              <span aria-hidden="true">·</span>
              <span>লেখক: {selectedBlog.authorName}</span>
            </div>

            <h1 className="font-display mt-2 text-2xl font-semibold leading-snug text-[#17201C] dark:text-[#EDF2EF] sm:text-3xl">
              {selectedBlog.title}
            </h1>

            <div className="mt-5 space-y-4 text-sm sm:text-base leading-relaxed text-[#2C3732] dark:text-[#C8D4CF]">
              {selectedBlog.content.split(/\n+/).map((para, idx) => (
                <p key={idx}>{para}</p>
              ))}
            </div>

            {selectedBlog.reference && (
              <p className="mt-6 border-t border-[#EEECE5] pt-4 text-xs text-[#526059] dark:border-[#1E2A25] dark:text-[#9CAEA6]">
                তথ্যসূত্র: {selectedBlog.reference}
              </p>
            )}

            {/* Linked Auto-Quiz Preview Box */}
            {linkedQuestions.length > 0 && (
              <div className="mt-6 rounded-xl border border-[#14533C]/25 bg-[#F4F9F6] p-5 dark:border-[#10B981]/30 dark:bg-[#0E241C]">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#14533C] dark:text-[#6EE7B7]">
                  <HelpCircle className="h-4 w-4" aria-hidden="true" />
                  <span>এই ব্লগ থেকে কুইজ ভান্ডারে যুক্ত প্রশ্ন</span>
                </div>
                {linkedQuestions.map((q) => (
                  <div key={q.id} className="mt-3">
                    <p className="text-sm font-semibold text-[#17201C] dark:text-[#EDF2EF]">
                      {q.bn.question}
                    </p>
                    <p className="mt-1 text-xs text-[#14533C] dark:text-[#6EE7B7]">
                      সঠিক উত্তর: {q.bn.options[q.correctIndex]}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onPlayBlogCategory(selectedBlog.categoryId)}
                className="inline-flex items-center gap-2 rounded-lg bg-[#14533C] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0F422F] dark:bg-[#10B981] dark:text-[#081C15] cursor-pointer"
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                <span>এই বিষয়ের কুইজ খেলুন</span>
              </button>
            </div>
          </div>
        </article>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-6">
      {/* Blog Top Header */}
      <div className="flex flex-col gap-4 rounded-xl border border-[#E4E1D8] bg-white p-6 dark:border-[#23312B] dark:bg-[#131C19] md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#17201C] dark:text-[#EDF2EF] sm:text-3xl">
            জ্ঞান ও বিষয়ভিত্তিক ব্লগ
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[#4A5751] dark:text-[#A9B8B1]">
            বিভিন্ন বিষয়ের ওপর প্রবন্ধ পড়ুন এবং নতুন ব্লগ পোস্ট করুন—প্রতিটি প্রকাশিত ব্লগ থেকে তদানুযায়ী কুইজ প্রশ্ন স্বয়ংক্রিয়ভাবে কুইজ ভান্ডারে যুক্ত হয়।
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowComposer((prev) => !prev);
            setStatusMsg(null);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#14533C] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-[#0F422F] dark:bg-[#10B981] dark:text-[#081C15] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <PenSquare className="h-4 w-4" aria-hidden="true" />
          <span>{showComposer ? 'ব্লগ ফর্ম বন্ধ করুন' : 'নতুন ব্লগ লিখুন'}</span>
        </button>
      </div>

      {/* Status Alert */}
      {statusMsg && (
        <div
          role="status"
          className={`mt-4 flex items-center gap-2 rounded-xl border px-4 py-3 text-xs sm:text-sm font-medium ${
            statusMsg.type === 'ok'
              ? 'border-[#059669]/30 bg-[#ECFDF5] text-[#065F46] dark:bg-[#0E2920] dark:text-[#6EE7B7]'
              : 'border-[#DC2626]/30 bg-[#FEF2F2] text-[#991B1B] dark:bg-[#2A1215] dark:text-[#FCA5A5]'
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* BLOG COMPOSER WITH AUTOMATIC QUIZ GENERATOR */}
      {showComposer && (
        <section className="mt-5 rounded-xl border border-[#14533C]/35 bg-white p-5 shadow-xs dark:border-[#10B981]/35 dark:bg-[#131C19] sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EEECE5] pb-4 dark:border-[#1E2A25]">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#17201C] dark:text-[#EDF2EF]">
                নতুন ব্লগ পোস্ট ও স্বয়ংক্রিয় কুইজ সংযোজন
              </h2>
              <p className="mt-0.5 text-xs text-[#526059] dark:text-[#9CAEA6]">
                ব্লগ প্রকাশ করলে এর বিষয়বস্তু থেকে তৈরি কুইজ প্রশ্নটি সরাসরি পোর্টালের মূল কুইজ ভান্ডারে যুক্ত হবে।
              </p>
            </div>

            {!currentUser?.emailVerified && (
              <button
                type="button"
                onClick={onSignIn}
                disabled={authBusy}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#14533C] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0F422F] dark:bg-[#10B981] dark:text-[#081C15] cursor-pointer"
              >
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                <span>প্রকাশ করতে জিমেইল লগইন</span>
              </button>
            )}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#526059] dark:text-[#9CAEA6]">
                ব্লগের শিরোনাম *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="যেমন: ইসলামের স্বর্ণযুগে আলোকবিজ্ঞানের আবিষ্কার"
                className="mt-1 w-full rounded-lg border border-[#D8D4C8] bg-[#FAF9F6] px-3 py-2 text-sm dark:border-[#2A3A33] dark:bg-[#0D1311]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#526059] dark:text-[#9CAEA6]">
                বিষয় / সেক্টর *
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#D8D4C8] bg-[#FAF9F6] px-3 py-2 text-sm dark:border-[#2A3A33] dark:bg-[#0D1311]"
              >
                {activeCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.bn.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-[#526059] dark:text-[#9CAEA6]">
                অটো-কুইজের কাঠিন্য স্তর
              </label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as Difficulty)}
                className="mt-1 w-full rounded-lg border border-[#D8D4C8] bg-[#FAF9F6] px-3 py-2 text-xs dark:border-[#2A3A33] dark:bg-[#0D1311]"
              >
                <option value="beginner">সহজ</option>
                <option value="intermediate">মাধ্যম</option>
                <option value="scholar">উচ্চতর</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#526059] dark:text-[#9CAEA6]">
                তথ্যসূত্র / গ্রন্থ (ঐচ্ছিক)
              </label>
              <input
                type="text"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                placeholder="যেমন: কিতাবুল মানাযির / সহীহ হাদিস"
                className="mt-1 w-full rounded-lg border border-[#D8D4C8] bg-[#FAF9F6] px-3 py-2 text-xs dark:border-[#2A3A33] dark:bg-[#0D1311]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#526059] dark:text-[#9CAEA6]">
                প্রচ্ছদ ছবি (লিংক বা প্রিসেট)
              </label>
              <select
                value={coverUrl}
                onChange={(e) => setCoverUrl(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#D8D4C8] bg-[#FAF9F6] px-3 py-2 text-xs dark:border-[#2A3A33] dark:bg-[#0D1311]"
              >
                {AVAILABLE_MEDIA_ASSETS.map((a) => (
                  <option key={a.id} value={a.url}>
                    {a.labelBn}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-3">
            <label className="block text-xs font-medium text-[#526059] dark:text-[#9CAEA6]">
              ব্লগের মূল বিষয়বস্তু *
            </label>
            <textarea
              rows={5}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="আপনার নির্বাচিত বিষয়ের ওপর বিস্তারিত তথ্যবহুল অনুচ্ছেদ লিখুন। এখান থেকে স্বয়ংক্রিয়ভাবে কুইজ তৈরি হবে..."
              className="mt-1 w-full rounded-lg border border-[#D8D4C8] bg-[#FAF9F6] px-3 py-2 text-sm dark:border-[#2A3A33] dark:bg-[#0D1311]"
            />
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleBuildAutoQuiz}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#14533C] px-4 py-2 text-xs font-semibold text-[#14533C] hover:bg-[#ECFDF5] dark:border-[#6EE7B7] dark:text-[#6EE7B7] dark:hover:bg-[#0E2920] cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>ব্লগ থেকে অটো-কুইজ তৈরি/পর্যালোচনা করুন</span>
            </button>
          </div>

          {/* Preview / Edit Auto-Generated Quiz */}
          {quizDraft && (
            <div className="mt-4 space-y-3 rounded-xl border border-[#14533C]/30 bg-[#F4F9F6] p-4 dark:border-[#10B981]/30 dark:bg-[#0E221B]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#14533C] dark:text-[#6EE7B7]">
                  স্বয়ংক্রিয়ভাবে তৈরি কুইজ প্রশ্ন (প্রয়োজনে সম্পাদনা করতে পারেন)
                </span>
              </div>
              <input
                type="text"
                value={quizDraft.bn.question}
                onChange={(e) =>
                  setQuizDraft({
                    ...quizDraft,
                    bn: { ...quizDraft.bn, question: e.target.value },
                  })
                }
                className="w-full rounded-lg border border-[#D8D4C8] bg-white px-3 py-2 text-xs font-medium dark:border-[#2A3A33] dark:bg-[#131C19]"
              />
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {[0, 1, 2, 3].map((optIdx) => (
                  <div key={optIdx} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="auto-quiz-correct"
                      checked={quizDraft.correctIndex === optIdx}
                      onChange={() => setQuizDraft({ ...quizDraft, correctIndex: optIdx })}
                      aria-label={`বিকল্প ${optIdx + 1} সঠিক`}
                    />
                    <input
                      type="text"
                      value={quizDraft.bn.options[optIdx]}
                      onChange={(e) => {
                        const opts = [...quizDraft.bn.options] as [
                          string,
                          string,
                          string,
                          string,
                        ];
                        opts[optIdx] = e.target.value;
                        setQuizDraft({
                          ...quizDraft,
                          bn: { ...quizDraft.bn, options: opts },
                        });
                      }}
                      className="flex-1 rounded-lg border border-[#D8D4C8] bg-white px-2.5 py-1.5 text-xs dark:border-[#2A3A33] dark:bg-[#131C19]"
                    />
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-[#526059] dark:text-[#9CAEA6]">
                রেডিও বাটনে ক্লিক করে সঠিক উত্তর নির্বাচন করা আছে। প্রকাশ করার সাথে সাথে প্রশ্নটি কুইজ ভান্ডারে সংযুক্ত হবে।
              </p>
            </div>
          )}

          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowComposer(false)}
              className="rounded-lg border border-[#D8D4C8] px-4 py-2 text-xs font-medium cursor-pointer"
            >
              বাতিল
            </button>
            <button
              type="button"
              onClick={handlePublishBlog}
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-[#14533C] px-5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#0F422F] dark:bg-[#10B981] dark:text-[#081C15] cursor-pointer disabled:opacity-60"
            >
              <FileText className="h-4 w-4" aria-hidden="true" />
              <span>
                {submitting
                  ? 'প্রকাশ হচ্ছে...'
                  : 'ব্লগ প্রকাশ করুন ও কুইজ ভান্ডারে যুক্ত করুন'}
              </span>
            </button>
          </div>
        </section>
      )}

      {/* Search & Category Filter */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              categoryFilter === 'all'
                ? 'bg-[#14533C] text-white dark:bg-[#10B981] dark:text-[#081C15]'
                : 'border border-[#E4E1D8] bg-white text-[#526059] hover:text-[#17201C] dark:border-[#23312B] dark:bg-[#131C19] dark:text-[#9CAEA6]'
            }`}
          >
            সকল বিষয়
          </button>
          {activeCategories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryFilter(cat.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                categoryFilter === cat.id
                  ? 'bg-[#14533C] text-white dark:bg-[#10B981] dark:text-[#081C15]'
                  : 'border border-[#E4E1D8] bg-white text-[#526059] hover:text-[#17201C] dark:border-[#23312B] dark:bg-[#131C19] dark:text-[#9CAEA6]'
              }`}
            >
              {cat.bn.name}
            </button>
          ))}
        </div>

        <div className="relative min-w-[220px]">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A857F]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ব্লগ খুঁজুন..."
            className="w-full rounded-lg border border-[#D8D4C8] bg-white py-1.5 pl-9 pr-3 text-xs text-[#17201C] placeholder-[#8A958F] dark:border-[#2A3A33] dark:bg-[#131C19] dark:text-[#EDF2EF]"
          />
        </div>
      </div>

      {/* Blog Articles Grid */}
      {filteredBlogs.length === 0 ? (
        <div className="mt-8 rounded-xl border border-[#E4E1D8] bg-white p-10 text-center text-sm text-[#526059] dark:border-[#23312B] dark:bg-[#131C19] dark:text-[#9CAEA6]">
          এই বিভাগে এখনো কোনো ব্লগ প্রবন্ধ নেই। প্রথম ব্লগটি আপনিই লিখুন!
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredBlogs.map((blog) => {
            const catName = getCategoryName(blog.categoryId);
            const isOwner = Boolean(currentUser?.uid && blog.authorUid === currentUser.uid);

            return (
              <article
                key={blog.id}
                className="flex flex-col justify-between overflow-hidden rounded-xl border border-[#E4E1D8] bg-white transition-shadow hover:shadow-md dark:border-[#23312B] dark:bg-[#131C19]"
              >
                <div>
                  <div className="relative h-44 w-full overflow-hidden bg-[#14533C]">
                    {blog.coverUrl && !brokenCovers[blog.id] ? (
                      <img
                        src={blog.coverUrl}
                        alt={blog.title}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setBrokenCovers((prev) => ({ ...prev, [blog.id]: true }))
                        }
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#14533C] to-[#0D3124] text-white">
                        <BookOpen className="h-9 w-9 text-[#E5C158]" aria-hidden="true" />
                      </div>
                    )}
                  </div>

                  <div className="p-5">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-semibold text-[#14533C] dark:text-[#6EE7B7]">
                        {catName}
                      </span>
                      <span className="text-[#6B7771] dark:text-[#8E9F98]">
                        {blog.authorName}
                      </span>
                    </div>

                    <h2 className="font-display mt-2 text-lg font-semibold leading-snug text-[#17201C] dark:text-[#EDF2EF]">
                      {blog.title}
                    </h2>
                    <p className="mt-2 line-clamp-3 text-xs sm:text-sm leading-relaxed text-[#4A5751] dark:text-[#A9B8B1]">
                      {blog.excerpt}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-[#EEECE5] px-5 py-3.5 dark:border-[#1E2A25]">
                  <button
                    type="button"
                    onClick={() => setSelectedBlog(blog)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#14533C] hover:underline dark:text-[#6EE7B7] cursor-pointer"
                  >
                    <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>বিস্তারিত পড়ুন</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onPlayBlogCategory(blog.categoryId)}
                      className="inline-flex items-center gap-1 rounded-md border border-[#14533C]/30 bg-[#F4F9F6] px-2.5 py-1 text-[11px] font-semibold text-[#14533C] hover:bg-[#E4F2EA] dark:border-[#10B981]/30 dark:bg-[#0E241C] dark:text-[#6EE7B7] cursor-pointer"
                    >
                      <Play className="h-3 w-3" aria-hidden="true" />
                      <span>কুইজ</span>
                    </button>

                    {isOwner && (
                      <button
                        type="button"
                        onClick={() => handleDeleteBlog(blog)}
                        className="rounded-md border border-[#DC2626]/30 p-1 text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
                        aria-label="ব্লগ মুছুন"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
