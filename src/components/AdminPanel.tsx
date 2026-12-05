import { useEffect, useMemo, useState } from 'react';
import { User, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import {
  CheckCircle2,
  Database,
  LogIn,
  LogOut,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  googleProvider,
} from '../firebase';
import {
  addAdminUidToDb,
  checkIsUserAdmin,
  deleteBlogFromDb,
  deleteBookFromDb,
  deleteCategoryFromDb,
  deleteLeaderboardEntryFromDb,
  deleteQuestionFromDb,
  deleteSlideFromDb,
  publishBlogWithAutoQuizToDb,
  sanitizeId,
  saveBookToDb,
  saveCategoryToDb,
  saveQuestionToDb,
  saveSiteSettingsToDb,
  saveSlideToDb,
  seedDefaultsToFirestore,
} from '../services/firestoreService';
import {
  BlogPost,
  CategoryMeta,
  Difficulty,
  HeroSlide,
  Language,
  LeaderboardEntry,
  LibraryBook,
  QuizQuestion,
  SiteSettings,
} from '../types';
import { AVAILABLE_MEDIA_ASSETS } from '../data/defaults';
import { BOOK_COVER_PRESETS } from '../data/booksAndBlogs';
import { generateQuizFromBlog, GeneratedQuizDraft } from '../utils/autoQuiz';
import { downloadBookAsPdf } from '../utils/pdfBook';

interface AdminPanelProps {
  language: Language;
  siteSettings: SiteSettings;
  slides: HeroSlide[];
  categories: CategoryMeta[];
  questions: QuizQuestion[];
  books: LibraryBook[];
  blogs: BlogPost[];
  leaderboard: LeaderboardEntry[];
  hasDbSettings: boolean;
}

type AdminTab = 'menu' | 'slides' | 'categories' | 'questions' | 'books' | 'blogs' | 'rewards';

const NAV_FIELD_LABELS: Record<'home' | 'study' | 'blog' | 'leaderboard' | 'about' | 'startQuiz', string> = {
  home: 'হোম',
  study: 'পাঠাগার',
  blog: 'ব্লগ',
  leaderboard: 'লিডারবোর্ড',
  about: 'সম্পর্কে',
  startQuiz: 'কুইজ শুরু বাটন',
};

const ACTION_TYPE_LABELS: Record<HeroSlide['actionType'], string> = {
  quiz: 'কুইজ শুরু',
  study: 'পাঠাগার',
  leaderboard: 'লিডারবোর্ড',
};

const DIFFICULTY_TEXT: Record<Difficulty, string> = {
  beginner: 'সহজ',
  intermediate: 'মাধ্যম',
  scholar: 'উচ্চতর',
};

export function AdminPanel({
  language,
  siteSettings,
  slides,
  categories,
  questions,
  books,
  blogs,
  leaderboard,
  hasDbSettings,
}: AdminPanelProps) {
  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [isAdminUser, setIsAdminUser] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [activeTab, setActiveTab] = useState<AdminTab>('menu');
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  // Local editable drafts
  const [draftSettings, setDraftSettings] = useState<SiteSettings>(siteSettings);
  const [editingSlide, setEditingSlide] = useState<HeroSlide | null>(null);
  const [editingCategory, setEditingCategory] = useState<CategoryMeta | null>(null);
  const [editingQuestion, setEditingQuestion] = useState<QuizQuestion | null>(null);
  const [editingBook, setEditingBook] = useState<LibraryBook | null>(null);
  const [editingBlog, setEditingBlog] = useState<BlogPost | null>(null);
  const [editingBlogIsEdit, setEditingBlogIsEdit] = useState(false);
  const [blogQuizDraft, setBlogQuizDraft] = useState<GeneratedQuizDraft | null>(null);
  const [questionSearch, setQuestionSearch] = useState('');
  const [questionCatFilter, setQuestionCatFilter] = useState<string>('all');
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');

  useEffect(() => {
    setDraftSettings(siteSettings);
  }, [siteSettings]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (!u) {
        setIsAdminUser(false);
        setCheckingAuth(false);
        return;
      }
      const isOwner =
        Boolean(u.emailVerified) &&
        u.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();
      if (isOwner) {
        setIsAdminUser(true);
        setCheckingAuth(false);
        return;
      }
      const listed = u.emailVerified ? await checkIsUserAdmin(u.uid) : false;
      setIsAdminUser(listed);
      setCheckingAuth(false);
    });
    return () => unsub();
  }, []);

  const flashStatus = (type: 'ok' | 'err', text: string) => {
    setStatusMsg({ type, text });
    window.setTimeout(() => setStatusMsg(null), 5000);
  };

  const handleSignIn = async () => {
    setBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      flashStatus(
        'err',
        err instanceof Error ? err.message : 'গুগল লগইন ব্যর্থ হয়েছে। আবার চেষ্টা করুন।'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSeedDefaults = async () => {
    setBusy(true);
    try {
      await seedDefaultsToFirestore();
      flashStatus(
        'ok',
        'সমস্ত ডিফল্ট সেটিংস, স্লাইড, বিষয় ও ৪২টি প্রশ্ন ফায়ারবেসে সংরক্ষণ করা হয়েছে!'
      );
    } catch (err) {
      flashStatus('err', err instanceof Error ? err.message : 'ফায়ারবেসে সিঙ্ক ব্যর্থ হয়েছে');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveSettings = async () => {
    setBusy(true);
    try {
      await saveSiteSettingsToDb(draftSettings);
      flashStatus(
        'ok',
        'মেনু, ফুটার ও পুরস্কারের তথ্য ফায়ারবেসে সফলভাবে সংরক্ষিত হয়েছে!'
      );
    } catch (err) {
      flashStatus('err', err instanceof Error ? err.message : 'সংরক্ষণ ব্যর্থ হয়েছে');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveSlide = async () => {
    if (!editingSlide) return;
    setBusy(true);
    try {
      await saveSlideToDb(editingSlide);
      setEditingSlide(null);
      flashStatus('ok', 'স্লাইড সফলভাবে সংরক্ষিত হয়েছে!');
    } catch (err) {
      flashStatus('err', err instanceof Error ? err.message : 'স্লাইড সংরক্ষণ ব্যর্থ হয়েছে');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveCategory = async () => {
    if (!editingCategory) return;
    setBusy(true);
    try {
      await saveCategoryToDb(editingCategory);
      setEditingCategory(null);
      flashStatus('ok', 'বিষয়/সেক্টর সফলভাবে সংরক্ষিত হয়েছে!');
    } catch (err) {
      flashStatus('err', err instanceof Error ? err.message : 'বিষয় সংরক্ষণ ব্যর্থ হয়েছে');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveQuestion = async () => {
    if (!editingQuestion) return;
    setBusy(true);
    try {
      await saveQuestionToDb(editingQuestion);
      setEditingQuestion(null);
      flashStatus('ok', 'প্রশ্ন সফলভাবে সংরক্ষিত হয়েছে!');
    } catch (err) {
      flashStatus('err', err instanceof Error ? err.message : 'প্রশ্ন সংরক্ষণ ব্যর্থ হয়েছে');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveBook = async () => {
    if (!editingBook) return;
    setBusy(true);
    try {
      await saveBookToDb(editingBook);
      setEditingBook(null);
      flashStatus('ok', 'বই ও প্রচ্ছদ সফলভাবে ফায়ারবেসে সংরক্ষিত হয়েছে!');
    } catch (err) {
      flashStatus('err', err instanceof Error ? err.message : 'বই সংরক্ষণ ব্যর্থ হয়েছে');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveBlogWithAutoQuiz = async () => {
    if (!editingBlog) return;
    setBusy(true);
    try {
      const catName =
        categories.find((c) => c.id === editingBlog.categoryId)?.bn.name ?? editingBlog.categoryId;
      const quizToSave =
        blogQuizDraft ??
        generateQuizFromBlog({
          title: editingBlog.title,
          categoryId: editingBlog.categoryId,
          categoryName: catName,
          content: editingBlog.content,
          reference: editingBlog.reference,
          difficulty: 'intermediate',
        });

      await publishBlogWithAutoQuizToDb({
        blog: editingBlog,
        quizDraft: {
          difficulty: quizToSave.difficulty,
          correctIndex: quizToSave.correctIndex,
          bn: quizToSave.bn,
        },
        isEdit: editingBlogIsEdit,
      });
      setEditingBlog(null);
      setBlogQuizDraft(null);
      flashStatus(
        'ok',
        'ব্লগ প্রকাশিত হয়েছে এবং এর তদানুযায়ী কুইজ প্রশ্ন স্বয়ংক্রিয়ভাবে কুইজ ভান্ডারে যুক্ত হয়েছে!'
      );
    } catch (err) {
      flashStatus('err', err instanceof Error ? err.message : 'ব্লগ প্রকাশ ব্যর্থ হয়েছে');
    } finally {
      setBusy(false);
    }
  };

  const filteredQuestions = useMemo(() => {
    const qLower = questionSearch.trim().toLowerCase();
    return questions.filter((q) => {
      if (questionCatFilter !== 'all' && q.categoryId !== questionCatFilter) return false;
      if (!qLower) return true;
      return q[language].question.toLowerCase().includes(qLower);
    });
  }, [language, questions, questionCatFilter, questionSearch]);

  if (checkingAuth) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 text-center text-sm text-[#526059] dark:text-[#9CAEA6]">
        অ্যাডমিন অনুমোদন যাচাই করা হচ্ছে...
      </div>
    );
  }

  if (!user || !isAdminUser) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12 sm:px-6">
        <div className="rounded-xl border border-[#E4E1D8] bg-white p-6 text-center shadow-xs dark:border-[#23312B] dark:bg-[#131C19] sm:p-8">
          <ShieldCheck className="mx-auto h-10 w-10 text-[#14533C] dark:text-[#6EE7B7]" aria-hidden="true" />
          <h1 className="font-display mt-3 text-2xl font-semibold text-[#17201C] dark:text-[#EDF2EF]">
            অ্যাডমিন কন্ট্রোল প্যানেল
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#4A5751] dark:text-[#A9B8B1]">
            মেনু, ফুটার, স্লাইডশো, বিষয়/সেক্টর, কুইজ প্রশ্ন এবং ১ম-২য়-৩য় পুরস্কার সম্পাদনা করতে অনুমোদিত গুগল অ্যাকাউন্ট দিয়ে লগইন করুন।
          </p>

          {user && !isAdminUser && (
            <div className="mt-4 rounded-lg border border-[#DC2626]/30 bg-[#FEF2F2] p-3 text-xs text-[#991B1B] dark:bg-[#2A1215] dark:text-[#FCA5A5]">
              বর্তমান অ্যাকাউন্ট ({user.email}) অ্যাডমিন তালিকায় নেই। অনুগ্রহ করে {BOOTSTRAPPED_ADMIN_EMAIL} দিয়ে লগইন করুন।
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleSignIn}
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-lg bg-[#14533C] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0F422F] dark:bg-[#10B981] dark:text-[#081C15] cursor-pointer"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              <span>
                {user
                  ? 'অ্যাডমিন জিমেইল দিয়ে লগইন করুন'
                  : 'গুগল দিয়ে অ্যাডমিন লগইন'}
              </span>
            </button>

            {user && (
              <button
                type="button"
                onClick={() => signOut(auth)}
                className="inline-flex items-center gap-2 rounded-lg border border-[#D8D4C8] px-4 py-2.5 text-sm font-medium text-[#37433E] hover:bg-[#F1EFE9] dark:border-[#2A3A33] dark:text-[#C5D1CC] cursor-pointer"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>সাইন আউট করুন</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const tabs: { id: AdminTab; label: string }[] = [
    { id: 'menu', label: 'মেনু ও ফুটার' },
    { id: 'slides', label: 'স্লাইডশো' },
    { id: 'categories', label: 'বিষয় / সেক্টর' },
    { id: 'questions', label: 'কুইজ প্রশ্ন' },
    { id: 'books', label: 'বই ও পিডিএফ' },
    { id: 'blogs', label: 'ব্লগ ও অটো-কুইজ' },
    { id: 'rewards', label: 'পুরস্কার (১ম-৩য়) ও লিডারবোর্ড' },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-6">
      {/* Admin Top Header */}
      <div className="flex flex-col gap-4 rounded-xl border border-[#E4E1D8] bg-white p-5 dark:border-[#23312B] dark:bg-[#131C19] sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#14533C] dark:text-[#6EE7B7]">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <span>{user.email}</span>
          </div>
          <h1 className="font-display mt-1 text-2xl font-semibold text-[#17201C] dark:text-[#EDF2EF]">
            পোর্টাল অ্যাডমিন স্টুডিও
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSeedDefaults}
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#14533C]/40 bg-[#F1F8F4] px-3.5 py-2 text-xs font-semibold text-[#14533C] hover:bg-[#E2F2E8] dark:border-[#10B981]/40 dark:bg-[#0E2920] dark:text-[#6EE7B7] whitespace-nowrap cursor-pointer"
          >
            <UploadCloud className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {hasDbSettings
                ? 'ডিফল্ট ডেটা রিসেট/সিঙ্ক'
                : 'ফায়ারবেসে প্রাথমিক ডেটা সেভ করুন'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => signOut(auth)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8D4C8] px-3.5 py-2 text-xs font-medium text-[#526059] hover:bg-[#F1EFE9] dark:border-[#2A3A33] dark:text-[#9CAEA6] whitespace-nowrap cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>লগআউট</span>
          </button>
        </div>
      </div>

      {/* Status Toast */}
      {statusMsg && (
        <div
          role="status"
          className={`mt-4 flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium ${
            statusMsg.type === 'ok'
              ? 'border-[#059669]/30 bg-[#ECFDF5] text-[#065F46] dark:bg-[#0E2920] dark:text-[#6EE7B7]'
              : 'border-[#DC2626]/30 bg-[#FEF2F2] text-[#991B1B] dark:bg-[#2A1215] dark:text-[#FCA5A5]'
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* Admin Tabs */}
      <div className="mt-5 flex flex-wrap gap-1.5 rounded-xl border border-[#E4E1D8] bg-[#F1EFE9] p-1.5 dark:border-[#23312B] dark:bg-[#141D1A]">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === tab.id
                ? 'bg-white text-[#14533C] shadow-xs dark:bg-[#1E2B26] dark:text-[#6EE7B7]'
                : 'text-[#526059] hover:text-[#17201C] dark:text-[#9CAEA6]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: MENU, HERO & FOOTER */}
      {activeTab === 'menu' && (
        <div className="mt-6 space-y-6 rounded-xl border border-[#E4E1D8] bg-white p-6 dark:border-[#23312B] dark:bg-[#131C19]">
          <div>
            <label className="block text-xs font-semibold text-[#526059] dark:text-[#9CAEA6]">
              পোর্টালের মূল নাম (শিরোনাম)
            </label>
            <input
              type="text"
              value={draftSettings.brandBn}
              onChange={(e) => setDraftSettings({ ...draftSettings, brandBn: e.target.value })}
              placeholder="যেমন: আলোর পথে সফর"
              className="mt-1 w-full rounded-lg border border-[#D8D4C8] bg-[#FAF9F6] px-3 py-2 text-sm dark:border-[#2A3A33] dark:bg-[#0D1311]"
            />
          </div>

          {/* Menu Design Labels */}
          <div className="border-t border-[#EEECE5] pt-5 dark:border-[#1E2A25]">
            <h2 className="text-sm font-semibold text-[#17201C] dark:text-[#EDF2EF]">
              টপ মেনু নেভিগেশন লেবেলসমূহ
            </h2>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {(['home', 'study', 'blog', 'leaderboard', 'about', 'startQuiz'] as const).map((key) => (
                <div key={key} className="space-y-1.5">
                  <label className="block text-[11px] font-medium text-[#526059] dark:text-[#9CAEA6]">
                    {NAV_FIELD_LABELS[key]}
                  </label>
                  <input
                    type="text"
                    placeholder={NAV_FIELD_LABELS[key]}
                    value={draftSettings.navLabelsBn[key] ?? NAV_FIELD_LABELS[key]}
                    onChange={(e) =>
                      setDraftSettings({
                        ...draftSettings,
                        navLabelsBn: { ...draftSettings.navLabelsBn, [key]: e.target.value },
                      })
                    }
                    className="w-full rounded-lg border border-[#D8D4C8] bg-[#FAF9F6] px-2.5 py-1.5 text-xs dark:border-[#2A3A33] dark:bg-[#0D1311]"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Hero Headlines */}
          <div className="border-t border-[#EEECE5] pt-5 dark:border-[#1E2A25]">
            <h2 className="text-sm font-semibold text-[#17201C] dark:text-[#EDF2EF]">
              হোমপেজ শিরোনাম ও পরিচিতি
            </h2>
            <div className="mt-3 space-y-3">
              <div>
                <label className="block text-xs text-[#526059] dark:text-[#9CAEA6]">
                  উপরের ছোট পরিচিতি (কিকার)
                </label>
                <input
                  type="text"
                  placeholder="যেমন: সার্বজনীন জ্ঞান ও নৈতিকতা প্ল্যাটফর্ম"
                  value={draftSettings.heroKickerBn}
                  onChange={(e) =>
                    setDraftSettings({ ...draftSettings, heroKickerBn: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-[#D8D4C8] bg-[#FAF9F6] px-3 py-2 text-xs dark:border-[#2A3A33] dark:bg-[#0D1311]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#526059] dark:text-[#9CAEA6]">
                  হোমপেজের প্রধান শিরোনাম
                </label>
                <input
                  type="text"
                  placeholder="প্রধান শিরোনাম লিখুন"
                  value={draftSettings.heroTitleBn}
                  onChange={(e) =>
                    setDraftSettings({ ...draftSettings, heroTitleBn: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-[#D8D4C8] bg-[#FAF9F6] px-3 py-2 text-sm dark:border-[#2A3A33] dark:bg-[#0D1311]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#526059] dark:text-[#9CAEA6]">
                  সংক্ষিপ্ত বর্ণনা (উপ-শিরোনাম)
                </label>
                <textarea
                  rows={2}
                  placeholder="পোর্টালের সংক্ষিপ্ত বর্ণনা লিখুন"
                  value={draftSettings.heroSubtitleBn}
                  onChange={(e) =>
                    setDraftSettings({ ...draftSettings, heroSubtitleBn: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-[#D8D4C8] bg-[#FAF9F6] px-3 py-2 text-xs dark:border-[#2A3A33] dark:bg-[#0D1311]"
                />
              </div>
            </div>
          </div>

          {/* Footer Information */}
          <div className="border-t border-[#EEECE5] pt-5 dark:border-[#1E2A25]">
            <h2 className="text-sm font-semibold text-[#17201C] dark:text-[#EDF2EF]">
              ফুটার ইনফরমেশন
            </h2>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs text-[#526059] dark:text-[#9CAEA6]">
                  কপিরাইট বার্তা
                </label>
                <input
                  type="text"
                  placeholder="সর্বস্বত্ব সংরক্ষিত..."
                  value={draftSettings.footerCopyrightBn}
                  onChange={(e) =>
                    setDraftSettings({ ...draftSettings, footerCopyrightBn: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-[#D8D4C8] bg-[#FAF9F6] px-3 py-2 text-xs dark:border-[#2A3A33] dark:bg-[#0D1311]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#526059] dark:text-[#9CAEA6]">
                  ফুটার নোট / স্লোগান
                </label>
                <input
                  type="text"
                  placeholder="যেমন: উন্মুক্ত ও সার্বজনীন জ্ঞানচর্চা পোর্টাল"
                  value={draftSettings.footerContactNoteBn}
                  onChange={(e) =>
                    setDraftSettings({ ...draftSettings, footerContactNoteBn: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-[#D8D4C8] bg-[#FAF9F6] px-3 py-2 text-xs dark:border-[#2A3A33] dark:bg-[#0D1311]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#526059] dark:text-[#9CAEA6]">
                  প্রস্তুতকারক / ক্রেডিট নাম (ফুটারে ক্লিকেবল অ্যাডমিন লিংক)
                </label>
                <input
                  type="text"
                  placeholder="যেমন: Rstsbd"
                  value={draftSettings.footerAttributionName}
                  onChange={(e) =>
                    setDraftSettings({ ...draftSettings, footerAttributionName: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-[#D8D4C8] bg-[#FAF9F6] px-3 py-2 text-xs dark:border-[#2A3A33] dark:bg-[#0D1311]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#526059] dark:text-[#9CAEA6]">
                  ক্রেডিট ওয়েব লিংক
                </label>
                <input
                  type="url"
                  placeholder="https://..."
                  value={draftSettings.footerAttributionUrl}
                  onChange={(e) =>
                    setDraftSettings({ ...draftSettings, footerAttributionUrl: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-[#D8D4C8] bg-[#FAF9F6] px-3 py-2 text-xs dark:border-[#2A3A33] dark:bg-[#0D1311]"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleSaveSettings}
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-lg bg-[#14533C] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0F422F] dark:bg-[#10B981] dark:text-[#081C15] cursor-pointer"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              <span>ফায়ারবেসে সেভ করুন</span>
            </button>
          </div>
        </div>
      )}

      {/* TAB 2: SLIDESHOW */}
      {activeTab === 'slides' && (
        <div className="mt-6 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#17201C] dark:text-[#EDF2EF]">
              হোমপেজ স্লাইডশো ব্যবস্থাপনা
            </h2>
            <button
              type="button"
              onClick={() =>
                setEditingSlide({
                  id: `slide-${Date.now()}`,
                  order: slides.length + 1,
                  active: true,
                  imageUrl: AVAILABLE_MEDIA_ASSETS[0].url,
                  actionType: 'quiz',
                  actionCategoryId: 'all',
                  bn: { kicker: 'নতুন পর্ব', title: '', subtitle: '', ctaLabel: 'কুইজ শুরু' },
                  en: { kicker: 'নতুন পর্ব', title: '', subtitle: '', ctaLabel: 'কুইজ শুরু' },
                })
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#14533C] px-4 py-2 text-xs font-semibold text-white dark:bg-[#10B981] dark:text-[#081C15] cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>নতুন স্লাইড যোগ করুন</span>
            </button>
          </div>

          {editingSlide && (
            <div className="rounded-xl border border-[#14533C]/40 bg-white p-5 dark:border-[#10B981]/40 dark:bg-[#131C19]">
              <h3 className="text-sm font-semibold text-[#17201C] dark:text-[#EDF2EF]">
                স্লাইড সম্পাদনা
              </h3>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-xs text-[#526059]">ক্রম নম্বর</label>
                  <input
                    type="number"
                    value={editingSlide.order}
                    onChange={(e) =>
                      setEditingSlide({ ...editingSlide, order: Number(e.target.value) })
                    }
                    className="mt-1 w-full rounded-lg border border-[#D8D4C8] bg-[#FAF9F6] px-3 py-2 text-xs dark:border-[#2A3A33] dark:bg-[#0D1311]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#526059]">বাটনের কাজ</label>
                  <select
                    value={editingSlide.actionType}
                    onChange={(e) =>
                      setEditingSlide({
                        ...editingSlide,
                        actionType: e.target.value as HeroSlide['actionType'],
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-[#D8D4C8] bg-[#FAF9F6] px-3 py-2 text-xs dark:border-[#2A3A33] dark:bg-[#0D1311]"
                  >
                    <option value="quiz">কুইজ শুরু করুন</option>
                    <option value="study">পাঠাগার খুলুন</option>
                    <option value="leaderboard">লিডারবোর্ড ও পুরস্কার দেখুন</option>
                  </select>
                </div>
                <div className="flex items-end">
                  <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingSlide.active}
                      onChange={(e) =>
                        setEditingSlide({ ...editingSlide, active: e.target.checked })
                      }
                    />
                    <span>স্লাইড সক্রিয়</span>
                  </label>
                </div>
              </div>

              <div className="mt-3">
                <label className="block text-xs text-[#526059]">
                  ছবি নির্বাচন করুন অথবা ছবির লিংক দিন
                </label>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {AVAILABLE_MEDIA_ASSETS.map((asset) => (
                    <button
                      key={asset.id}
                      type="button"
                      onClick={() => setEditingSlide({ ...editingSlide, imageUrl: asset.url })}
                      className={`rounded-md border px-2.5 py-1 text-xs cursor-pointer ${
                        editingSlide.imageUrl === asset.url
                          ? 'border-[#14533C] bg-[#ECFDF5] text-[#14533C] dark:border-[#10B981] dark:bg-[#0E2920] dark:text-[#6EE7B7]'
                          : 'border-[#D8D4C8] dark:border-[#2A3A33]'
                      }`}
                    >
                      {asset.labelBn}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  placeholder="ছবির ঠিকানা (URL)"
                  value={editingSlide.imageUrl}
                  onChange={(e) =>
                    setEditingSlide({ ...editingSlide, imageUrl: e.target.value })
                  }
                  className="mt-2 w-full rounded-lg border border-[#D8D4C8] bg-[#FAF9F6] px-3 py-2 text-xs dark:border-[#2A3A33] dark:bg-[#0D1311]"
                />
              </div>

              <div className="mt-4 space-y-2.5">
                <span className="block text-xs font-semibold text-[#14533C] dark:text-[#6EE7B7]">
                  স্লাইডের তথ্য (বাংলা)
                </span>
                <input
                  type="text"
                  placeholder="ছোট শিরোনাম / পর্ব"
                  value={editingSlide.bn.kicker}
                  onChange={(e) =>
                    setEditingSlide({
                      ...editingSlide,
                      bn: { ...editingSlide.bn, kicker: e.target.value },
                    })
                  }
                  className="w-full rounded-lg border border-[#D8D4C8] bg-[#FAF9F6] px-3 py-2 text-xs dark:border-[#2A3A33] dark:bg-[#0D1311]"
                />
                <input
                  type="text"
                  placeholder="মূল শিরোনাম"
                  value={editingSlide.bn.title}
                  onChange={(e) =>
                    setEditingSlide({
                      ...editingSlide,
                      bn: { ...editingSlide.bn, title: e.target.value },
                    })
                  }
                  className="w-full rounded-lg border border-[#D8D4C8] bg-[#FAF9F6] px-3 py-2 text-xs dark:border-[#2A3A33] dark:bg-[#0D1311]"
                />
                <textarea
                  rows={2}
                  placeholder="সংক্ষিপ্ত বিবরণ"
                  value={editingSlide.bn.subtitle}
                  onChange={(e) =>
                    setEditingSlide({
                      ...editingSlide,
                      bn: { ...editingSlide.bn, subtitle: e.target.value },
                    })
                  }
                  className="w-full rounded-lg border border-[#D8D4C8] bg-[#FAF9F6] px-3 py-2 text-xs dark:border-[#2A3A33] dark:bg-[#0D1311]"
                />
                <input
                  type="text"
                  placeholder="বাটনের লেখা (যেমন: এখনই শুরু করুন)"
                  value={editingSlide.bn.ctaLabel}
                  onChange={(e) =>
                    setEditingSlide({
                      ...editingSlide,
                      bn: { ...editingSlide.bn, ctaLabel: e.target.value },
                    })
                  }
                  className="w-full rounded-lg border border-[#D8D4C8] bg-[#FAF9F6] px-3 py-2 text-xs dark:border-[#2A3A33] dark:bg-[#0D1311]"
                />
              </div>

              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingSlide(null)}
                  className="rounded-lg border border-[#D8D4C8] px-4 py-2 text-xs cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="button"
                  onClick={handleSaveSlide}
                  disabled={busy}
                  className="rounded-lg bg-[#14533C] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                >
                  স্লাইড সেভ করুন
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {slides.map((s) => (
              <div
                key={s.id}
                className="flex flex-col justify-between rounded-xl border border-[#E4E1D8] bg-white p-4 dark:border-[#23312B] dark:bg-[#131C19]"
              >
                <div>
                  <img
                    src={s.imageUrl}
                    alt={s[language].title}
                    referrerPolicy="no-referrer"
                    className="h-32 w-full rounded-lg object-cover"
                  />
                  <p className="mt-2 font-mono-num text-[11px] text-[#526059]">
                    #{s.order} · {s.active ? 'সক্রিয়' : 'লুকানো'} · {ACTION_TYPE_LABELS[s.actionType]}
                  </p>
                  <h3 className="mt-1 text-sm font-semibold">{s[language].title}</h3>
                </div>
                <div className="mt-3 flex gap-2 border-t border-[#EEECE5] pt-3 dark:border-[#1E2A25]">
                  <button
                    type="button"
                    onClick={() => setEditingSlide(s)}
                    className="flex-1 rounded-md border border-[#D8D4C8] py-1.5 text-xs font-medium cursor-pointer"
                  >
                    সম্পাদনা
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteSlideFromDb(s.id)}
                    className="rounded-md border border-[#DC2626]/30 px-2.5 py-1.5 text-xs text-[#DC2626] cursor-pointer"
                    aria-label="স্লাইড মুছুন"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: CATEGORIES / SECTORS */}
      {activeTab === 'categories' && (
        <div className="mt-6 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#17201C] dark:text-[#EDF2EF]">
              কুইজের বিষয় ও সেক্টরসমূহ
            </h2>
            <button
              type="button"
              onClick={() =>
                setEditingCategory({
                  id: `sector-${Date.now()}`,
                  order: categories.length + 1,
                  active: true,
                  bn: { name: '', subtitle: '', description: '' },
                  en: { name: '', subtitle: '', description: '' },
                })
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#14533C] px-4 py-2 text-xs font-semibold text-white dark:bg-[#10B981] dark:text-[#081C15] cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>নতুন বিষয় যোগ করুন</span>
            </button>
          </div>

          {editingCategory && (
            <div className="rounded-xl border border-[#14533C]/40 bg-white p-5 dark:border-[#10B981]/40 dark:bg-[#131C19]">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-xs text-[#526059]">পরিচিতি কোড (স্লাগ)</label>
                  <input
                    type="text"
                    value={editingCategory.id}
                    onChange={(e) =>
                      setEditingCategory({
                        ...editingCategory,
                        id: sanitizeId(e.target.value),
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-[#D8D4C8] bg-[#FAF9F6] px-3 py-2 text-xs font-mono-num dark:border-[#2A3A33] dark:bg-[#0D1311]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#526059]">ক্রম নম্বর</label>
                  <input
                    type="number"
                    value={editingCategory.order ?? 1}
                    onChange={(e) =>
                      setEditingCategory({ ...editingCategory, order: Number(e.target.value) })
                    }
                    className="mt-1 w-full rounded-lg border border-[#D8D4C8] bg-[#FAF9F6] px-3 py-2 text-xs dark:border-[#2A3A33] dark:bg-[#0D1311]"
                  />
                </div>
                <div className="flex items-end">
                  <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingCategory.active !== false}
                      onChange={(e) =>
                        setEditingCategory({ ...editingCategory, active: e.target.checked })
                      }
                    />
                    <span>সক্রিয়</span>
                  </label>
                </div>
              </div>

              <div className="mt-4 space-y-2.5">
                <span className="block text-xs font-semibold text-[#14533C] dark:text-[#6EE7B7]">
                  বিষয়ের বিবরণ (বাংলা)
                </span>
                <input
                  type="text"
                  placeholder="বিষয়ের নাম"
                  value={editingCategory.bn.name}
                  onChange={(e) =>
                    setEditingCategory({
                      ...editingCategory,
                      bn: { ...editingCategory.bn, name: e.target.value },
                    })
                  }
                  className="w-full rounded-lg border border-[#D8D4C8] bg-[#FAF9F6] px-3 py-2 text-xs dark:border-[#2A3A33] dark:bg-[#0D1311]"
                />
                <input
                  type="text"
                  placeholder="উপ-শিরোনাম"
                  value={editingCategory.bn.subtitle}
                  onChange={(e) =>
                    setEditingCategory({
                      ...editingCategory,
                      bn: { ...editingCategory.bn, subtitle: e.target.value },
                    })
                  }
                  className="w-full rounded-lg border border-[#D8D4C8] bg-[#FAF9F6] px-3 py-2 text-xs dark:border-[#2A3A33] dark:bg-[#0D1311]"
                />
                <textarea
                  rows={2}
                  placeholder="সংক্ষিপ্ত বিবরণ"
                  value={editingCategory.bn.description}
                  onChange={(e) =>
                    setEditingCategory({
                      ...editingCategory,
                      bn: { ...editingCategory.bn, description: e.target.value },
                    })
                  }
                  className="w-full rounded-lg border border-[#D8D4C8] bg-[#FAF9F6] px-3 py-2 text-xs dark:border-[#2A3A33] dark:bg-[#0D1311]"
                />
              </div>

              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingCategory(null)}
                  className="rounded-lg border border-[#D8D4C8] px-4 py-2 text-xs cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="button"
                  onClick={handleSaveCategory}
                  disabled={busy}
                  className="rounded-lg bg-[#14533C] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                >
                  বিষয় সেভ করুন
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="flex flex-col justify-between rounded-xl border border-[#E4E1D8] bg-white p-4 dark:border-[#23312B] dark:bg-[#131C19]"
              >
                <div>
                  <p className="font-mono-num text-[11px] text-[#526059]">
                    {cat.id} · #{cat.order ?? 1} · {cat.active !== false ? 'সক্রিয়' : 'লুকানো'}
                  </p>
                  <h3 className="mt-1 text-base font-semibold">{cat[language].name}</h3>
                  <p className="mt-1 text-xs text-[#526059] dark:text-[#9CAEA6]">
                    {cat[language].description}
                  </p>
                </div>
                <div className="mt-4 flex gap-2 border-t border-[#EEECE5] pt-3 dark:border-[#1E2A25]">
                  <button
                    type="button"
                    onClick={() => setEditingCategory(cat)}
                    className="flex-1 rounded-md border border-[#D8D4C8] py-1.5 text-xs font-medium cursor-pointer"
                  >
                    সম্পাদনা
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteCategoryFromDb(cat.id)}
                    className="rounded-md border border-[#DC2626]/30 px-2.5 py-1.5 text-xs text-[#DC2626] cursor-pointer"
                    aria-label="বিষয় মুছুন"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: QUESTIONS */}
      {activeTab === 'questions' && (
        <div className="mt-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="search"
                value={questionSearch}
                onChange={(e) => setQuestionSearch(e.target.value)}
                placeholder="প্রশ্ন খুঁজুন..."
                className="rounded-lg border border-[#D8D4C8] bg-white px-3 py-2 text-xs dark:border-[#2A3A33] dark:bg-[#131C19]"
              />
              <select
                value={questionCatFilter}
                onChange={(e) => setQuestionCatFilter(e.target.value)}
                className="rounded-lg border border-[#D8D4C8] bg-white px-3 py-2 text-xs dark:border-[#2A3A33] dark:bg-[#131C19]"
              >
                <option value="all">সকল বিষয়</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c[language].name}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() =>
                setEditingQuestion({
                  id: `q-${Date.now()}`,
                  categoryId: categories[0]?.id || 'quran',
                  difficulty: 'beginner',
                  correctIndex: 0,
                  active: true,
                  bn: {
                    question: '',
                    options: ['', '', '', ''],
                    explanation: '',
                    hint: '',
                    reference: '',
                  },
                  en: {
                    question: '',
                    options: ['', '', '', ''],
                    explanation: '',
                    hint: '',
                    reference: '',
                  },
                })
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#14533C] px-4 py-2 text-xs font-semibold text-white dark:bg-[#10B981] dark:text-[#081C15] cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>নতুন প্রশ্ন যোগ করুন</span>
            </button>
          </div>

          {editingQuestion && (
            <div className="rounded-xl border border-[#14533C]/40 bg-white p-5 dark:border-[#10B981]/40 dark:bg-[#131C19]">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                <div>
                  <label className="block text-xs text-[#526059]">বিষয়</label>
                  <select
                    value={editingQuestion.categoryId}
                    onChange={(e) =>
                      setEditingQuestion({ ...editingQuestion, categoryId: e.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-[#D8D4C8] bg-[#FAF9F6] px-3 py-2 text-xs dark:border-[#2A3A33] dark:bg-[#0D1311]"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c[language].name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-[#526059]">কাঠিন্য স্তর</label>
                  <select
                    value={editingQuestion.difficulty}
                    onChange={(e) =>
                      setEditingQuestion({
                        ...editingQuestion,
                        difficulty: e.target.value as Difficulty,
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-[#D8D4C8] bg-[#FAF9F6] px-3 py-2 text-xs dark:border-[#2A3A33] dark:bg-[#0D1311]"
                  >
                    <option value="beginner">সহজ</option>
                    <option value="intermediate">মাধ্যম</option>
                    <option value="scholar">উচ্চতর</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-[#526059]">সঠিক বিকল্প (১–৪)</label>
                  <select
                    value={editingQuestion.correctIndex}
                    onChange={(e) =>
                      setEditingQuestion({
                        ...editingQuestion,
                        correctIndex: Number(e.target.value),
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-[#D8D4C8] bg-[#FAF9F6] px-3 py-2 text-xs dark:border-[#2A3A33] dark:bg-[#0D1311]"
                  >
                    <option value={0}>বিকল্প ১</option>
                    <option value={1}>বিকল্প ২</option>
                    <option value={2}>বিকল্প ৩</option>
                    <option value={3}>বিকল্প ৪</option>
                  </select>
                </div>
                <div className="flex items-end">
                  <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingQuestion.active !== false}
                      onChange={(e) =>
                        setEditingQuestion({ ...editingQuestion, active: e.target.checked })
                      }
                    />
                    <span>সক্রিয়</span>
                  </label>
                </div>
              </div>

              <div className="mt-4 space-y-2.5">
                <span className="block text-xs font-semibold text-[#14533C] dark:text-[#6EE7B7]">
                  প্রশ্ন ও ব্যাখ্যা (বাংলা)
                </span>
                <textarea
                  rows={2}
                  placeholder="প্রশ্ন লিখুন"
                  value={editingQuestion.bn.question}
                  onChange={(e) =>
                    setEditingQuestion({
                      ...editingQuestion,
                      bn: { ...editingQuestion.bn, question: e.target.value },
                    })
                  }
                  className="w-full rounded-lg border border-[#D8D4C8] bg-[#FAF9F6] px-3 py-2 text-xs dark:border-[#2A3A33] dark:bg-[#0D1311]"
                />
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {[0, 1, 2, 3].map((optIdx) => (
                    <input
                      key={optIdx}
                      type="text"
                      placeholder={`বিকল্প ${optIdx + 1}`}
                      value={editingQuestion.bn.options[optIdx]}
                      onChange={(e) => {
                        const nextOpts = [...editingQuestion.bn.options] as [
                          string,
                          string,
                          string,
                          string,
                        ];
                        nextOpts[optIdx] = e.target.value;
                        setEditingQuestion({
                          ...editingQuestion,
                          bn: { ...editingQuestion.bn, options: nextOpts },
                        });
                      }}
                      className="w-full rounded-lg border border-[#D8D4C8] bg-[#FAF9F6] px-3 py-1.5 text-xs dark:border-[#2A3A33] dark:bg-[#0D1311]"
                    />
                  ))}
                </div>
                <textarea
                  rows={2}
                  placeholder="ব্যাখ্যা লিখুন"
                  value={editingQuestion.bn.explanation}
                  onChange={(e) =>
                    setEditingQuestion({
                      ...editingQuestion,
                      bn: { ...editingQuestion.bn, explanation: e.target.value },
                    })
                  }
                  className="w-full rounded-lg border border-[#D8D4C8] bg-[#FAF9F6] px-3 py-2 text-xs dark:border-[#2A3A33] dark:bg-[#0D1311]"
                />
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <input
                    type="text"
                    placeholder="ইঙ্গিত (হিন্ট)"
                    value={editingQuestion.bn.hint}
                    onChange={(e) =>
                      setEditingQuestion({
                        ...editingQuestion,
                        bn: { ...editingQuestion.bn, hint: e.target.value },
                      })
                    }
                    className="w-full rounded-lg border border-[#D8D4C8] bg-[#FAF9F6] px-3 py-1.5 text-xs dark:border-[#2A3A33] dark:bg-[#0D1311]"
                  />
                  <input
                    type="text"
                    placeholder="সূত্র / রেফারেন্স"
                    value={editingQuestion.bn.reference}
                    onChange={(e) =>
                      setEditingQuestion({
                        ...editingQuestion,
                        bn: { ...editingQuestion.bn, reference: e.target.value },
                      })
                    }
                    className="w-full rounded-lg border border-[#D8D4C8] bg-[#FAF9F6] px-3 py-1.5 text-xs dark:border-[#2A3A33] dark:bg-[#0D1311]"
                  />
                </div>
              </div>

              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingQuestion(null)}
                  className="rounded-lg border border-[#D8D4C8] px-4 py-2 text-xs cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="button"
                  onClick={handleSaveQuestion}
                  disabled={busy}
                  className="rounded-lg bg-[#14533C] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                >
                  প্রশ্ন সেভ করুন
                </button>
              </div>
            </div>
          )}

          <div className="space-y-2">
            {filteredQuestions.map((q) => {
              const catLabel =
                categories.find((c) => c.id === q.categoryId)?.[language].name ?? q.categoryId;
              return (
                <div
                  key={q.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-[#E4E1D8] bg-white p-4 dark:border-[#23312B] dark:bg-[#131C19] sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <p className="font-mono-num text-[11px] text-[#526059]">
                      {q.id} · {catLabel} · {DIFFICULTY_TEXT[q.difficulty]} ·{' '}
                      {q.active !== false ? 'সক্রিয়' : 'লুকানো'}
                    </p>
                    <p className="mt-0.5 text-sm font-medium text-[#17201C] dark:text-[#EDF2EF]">
                      {q[language].question}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingQuestion(q)}
                      className="rounded-md border border-[#D8D4C8] px-3 py-1.5 text-xs font-medium cursor-pointer"
                    >
                      সম্পাদনা
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteQuestionFromDb(q.id)}
                      className="rounded-md border border-[#DC2626]/30 px-2.5 py-1.5 text-xs text-[#DC2626] cursor-pointer"
                      aria-label="প্রশ্ন মুছুন"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4B: BOOKS & DOWNLOADABLE PDF LIBRARY */}
      {activeTab === 'books' && (
        <div className="mt-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[#17201C] dark:text-[#EDF2EF]">
                পাঠাগারের বই, প্রচ্ছদ ও পিডিএফ ব্যবস্থাপনা
              </h2>
              <p className="text-xs text-[#526059] dark:text-[#9CAEA6]">
                এখানে যুক্ত করা প্রতিটি বই পাঠাগারে প্রচ্ছদসহ প্রদর্শিত হবে এবং প্রচ্ছদে ক্লিক করলে স্বয়ংক্রিয়ভাবে PDF ডাউনলোড হবে।
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setEditingBook({
                  id: `book-${Date.now()}`,
                  order: books.length + 1,
                  active: true,
                  categoryId: categories[0]?.id || 'quran',
                  title: '',
                  author: '',
                  coverUrl: BOOK_COVER_PRESETS[0].url,
                  pdfUrl: '',
                  summary: '',
                  content: '',
                  pagesEstimate: 4,
                })
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#14533C] px-4 py-2 text-xs font-semibold text-white dark:bg-[#10B981] dark:text-[#081C15] cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>নতুন বই যুক্ত করুন</span>
            </button>
          </div>

          {editingBook && (
            <div className="rounded-xl border border-[#14533C]/40 bg-white p-5 dark:border-[#10B981]/40 dark:bg-[#131C19]">
              <h3 className="text-sm font-semibold text-[#17201C] dark:text-[#EDF2EF]">
                বই ও প্রচ্ছদ তথ্য
              </h3>
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-xs text-[#526059]">বইয়ের নাম *</label>
                  <input
                    type="text"
                    placeholder="বইয়ের শিরোনাম"
                    value={editingBook.title}
                    onChange={(e) => setEditingBook({ ...editingBook, title: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-[#D8D4C8] bg-[#FAF9F6] px-3 py-2 text-xs dark:border-[#2A3A33] dark:bg-[#0D1311]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#526059]">লেখক / সংকলন *</label>
                  <input
                    type="text"
                    placeholder="লেখকের নাম"
                    value={editingBook.author}
                    onChange={(e) => setEditingBook({ ...editingBook, author: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-[#D8D4C8] bg-[#FAF9F6] px-3 py-2 text-xs dark:border-[#2A3A33] dark:bg-[#0D1311]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#526059]">বিষয় / ক্যাটাগরি</label>
                  <select
                    value={editingBook.categoryId}
                    onChange={(e) =>
                      setEditingBook({ ...editingBook, categoryId: e.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-[#D8D4C8] bg-[#FAF9F6] px-3 py-2 text-xs dark:border-[#2A3A33] dark:bg-[#0D1311]"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.bn.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mt-3">
                <label className="block text-xs text-[#526059]">
                  বইয়ের প্রচ্ছদ নির্বাচন করুন অথবা ছবির লিংক দিন *
                </label>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {BOOK_COVER_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setEditingBook({ ...editingBook, coverUrl: preset.url })}
                      className={`rounded-md border px-2.5 py-1 text-xs cursor-pointer ${
                        editingBook.coverUrl === preset.url
                          ? 'border-[#14533C] bg-[#ECFDF5] text-[#14533C] dark:border-[#10B981] dark:bg-[#0E2920] dark:text-[#6EE7B7]'
                          : 'border-[#D8D4C8] dark:border-[#2A3A33]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
                <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    placeholder="প্রচ্ছদ ছবির URL"
                    value={editingBook.coverUrl}
                    onChange={(e) => setEditingBook({ ...editingBook, coverUrl: e.target.value })}
                    className="w-full rounded-lg border border-[#D8D4C8] bg-[#FAF9F6] px-3 py-2 text-xs dark:border-[#2A3A33] dark:bg-[#0D1311]"
                  />
                  <input
                    type="text"
                    placeholder="সরাসরি PDF URL (ঐচ্ছিক — না দিলে বিষয়বস্তু থেকে অটো-PDF তৈরি হবে)"
                    value={editingBook.pdfUrl ?? ''}
                    onChange={(e) => setEditingBook({ ...editingBook, pdfUrl: e.target.value })}
                    className="w-full rounded-lg border border-[#D8D4C8] bg-[#FAF9F6] px-3 py-2 text-xs dark:border-[#2A3A33] dark:bg-[#0D1311]"
                  />
                </div>
              </div>

              <div className="mt-3 space-y-2.5">
                <input
                  type="text"
                  placeholder="বইয়ের সংক্ষিপ্ত পরিচিতি (সারসংক্ষেপ)"
                  value={editingBook.summary}
                  onChange={(e) => setEditingBook({ ...editingBook, summary: e.target.value })}
                  className="w-full rounded-lg border border-[#D8D4C8] bg-[#FAF9F6] px-3 py-2 text-xs dark:border-[#2A3A33] dark:bg-[#0D1311]"
                />
                <textarea
                  rows={5}
                  placeholder="বইয়ের মূল পাঠ্যবস্তু (প্রচ্ছদে ক্লিক করলে এই লেখাগুলোসহ বাংলা PDF তৈরি হয়ে ডাউনলোড হবে)"
                  value={editingBook.content}
                  onChange={(e) => setEditingBook({ ...editingBook, content: e.target.value })}
                  className="w-full rounded-lg border border-[#D8D4C8] bg-[#FAF9F6] px-3 py-2 text-xs dark:border-[#2A3A33] dark:bg-[#0D1311]"
                />
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-4">
                  <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingBook.active !== false}
                      onChange={(e) =>
                        setEditingBook({ ...editingBook, active: e.target.checked })
                      }
                    />
                    <span>পাঠাগারে প্রদর্শিত হবে</span>
                  </label>
                  <div className="flex items-center gap-1.5 text-xs">
                    <span>ক্রম:</span>
                    <input
                      type="number"
                      value={editingBook.order ?? 1}
                      onChange={(e) =>
                        setEditingBook({ ...editingBook, order: Number(e.target.value) })
                      }
                      className="w-16 rounded border border-[#D8D4C8] bg-[#FAF9F6] px-2 py-1 text-xs dark:border-[#2A3A33] dark:bg-[#0D1311]"
                    />
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingBook(null)}
                    className="rounded-lg border border-[#D8D4C8] px-4 py-2 text-xs cursor-pointer"
                  >
                    বাতিল
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveBook}
                    disabled={busy}
                    className="rounded-lg bg-[#14533C] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                  >
                    বই সেভ করুন
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {books.map((book) => {
              const catName =
                categories.find((c) => c.id === book.categoryId)?.bn.name ?? book.categoryId;
              return (
                <div
                  key={book.id}
                  className="flex flex-col justify-between rounded-xl border border-[#E4E1D8] bg-white p-3.5 dark:border-[#23312B] dark:bg-[#131C19]"
                >
                  <div>
                    <img
                      src={book.coverUrl}
                      alt={book.title}
                      referrerPolicy="no-referrer"
                      className="aspect-[3/4] w-full rounded-lg object-cover"
                    />
                    <p className="mt-2 font-mono-num text-[11px] text-[#526059]">
                      #{book.order ?? 1} · {catName} · {book.active !== false ? 'সক্রিয়' : 'লুকানো'}
                    </p>
                    <h3 className="mt-1 text-sm font-semibold text-[#17201C] dark:text-[#EDF2EF]">
                      {book.title}
                    </h3>
                    <p className="text-xs text-[#526059] dark:text-[#9CAEA6]">{book.author}</p>
                  </div>
                  <div className="mt-3 flex gap-1.5 border-t border-[#EEECE5] pt-2.5 dark:border-[#1E2A25]">
                    <button
                      type="button"
                      onClick={() => downloadBookAsPdf(book, catName)}
                      className="rounded-md border border-[#14533C]/40 px-2 py-1 text-[11px] font-medium text-[#14533C] dark:text-[#6EE7B7] cursor-pointer"
                    >
                      PDF পরীক্ষা
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingBook(book)}
                      className="flex-1 rounded-md border border-[#D8D4C8] py-1 text-xs font-medium cursor-pointer"
                    >
                      সম্পাদনা
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteBookFromDb(book.id)}
                      className="rounded-md border border-[#DC2626]/30 px-2 py-1 text-xs text-[#DC2626] cursor-pointer"
                      aria-label="বই মুছুন"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4C: BLOGS & AUTO-QUIZ MANAGEMENT */}
      {activeTab === 'blogs' && (
        <div className="mt-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[#17201C] dark:text-[#EDF2EF]">
                ব্লগ পোস্ট ও স্বয়ংক্রিয় কুইজ ভান্ডার ব্যবস্থাপনা
              </h2>
              <p className="text-xs text-[#526059] dark:text-[#9CAEA6]">
                নতুন ব্লগ তৈরি বা সম্পাদনা করলে তদানুযায়ী কুইজ প্রশ্ন স্বয়ংক্রিয়ভাবে কুইজ ভান্ডারে যুক্ত ও হালনাগাদ হবে।
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingBlogIsEdit(false);
                setBlogQuizDraft(null);
                setEditingBlog({
                  id: `blog-${Date.now()}`,
                  title: '',
                  categoryId: categories[0]?.id || 'quran',
                  excerpt: '',
                  content: '',
                  reference: '',
                  coverUrl: AVAILABLE_MEDIA_ASSETS[0].url,
                  authorUid: user.uid,
                  authorName: user.displayName || 'অ্যাডমিন সম্পাদক',
                  active: true,
                });
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#14533C] px-4 py-2 text-xs font-semibold text-white dark:bg-[#10B981] dark:text-[#081C15] cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>নতুন ব্লগ ও অটো-কুইজ লিখুন</span>
            </button>
          </div>

          {editingBlog && (
            <div className="rounded-xl border border-[#14533C]/40 bg-white p-5 dark:border-[#10B981]/40 dark:bg-[#131C19]">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs text-[#526059]">ব্লগের শিরোনাম *</label>
                  <input
                    type="text"
                    value={editingBlog.title}
                    onChange={(e) => setEditingBlog({ ...editingBlog, title: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-[#D8D4C8] bg-[#FAF9F6] px-3 py-2 text-xs dark:border-[#2A3A33] dark:bg-[#0D1311]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#526059]">বিষয়</label>
                  <select
                    value={editingBlog.categoryId}
                    onChange={(e) =>
                      setEditingBlog({ ...editingBlog, categoryId: e.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-[#D8D4C8] bg-[#FAF9F6] px-3 py-2 text-xs dark:border-[#2A3A33] dark:bg-[#0D1311]"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.bn.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  placeholder="তথ্যসূত্র (ঐচ্ছিক)"
                  value={editingBlog.reference ?? ''}
                  onChange={(e) => setEditingBlog({ ...editingBlog, reference: e.target.value })}
                  className="w-full rounded-lg border border-[#D8D4C8] bg-[#FAF9F6] px-3 py-2 text-xs dark:border-[#2A3A33] dark:bg-[#0D1311]"
                />
                <input
                  type="text"
                  placeholder="প্রচ্ছদ ছবির URL"
                  value={editingBlog.coverUrl ?? ''}
                  onChange={(e) => setEditingBlog({ ...editingBlog, coverUrl: e.target.value })}
                  className="w-full rounded-lg border border-[#D8D4C8] bg-[#FAF9F6] px-3 py-2 text-xs dark:border-[#2A3A33] dark:bg-[#0D1311]"
                />
              </div>

              <textarea
                rows={4}
                placeholder="ব্লগের মূল প্রবন্ধ..."
                value={editingBlog.content}
                onChange={(e) => setEditingBlog({ ...editingBlog, content: e.target.value })}
                className="mt-3 w-full rounded-lg border border-[#D8D4C8] bg-[#FAF9F6] px-3 py-2 text-xs dark:border-[#2A3A33] dark:bg-[#0D1311]"
              />

              <div className="mt-3">
                <button
                  type="button"
                  onClick={() => {
                    const catName =
                      categories.find((c) => c.id === editingBlog.categoryId)?.bn.name ??
                      editingBlog.categoryId;
                    setBlogQuizDraft(
                      generateQuizFromBlog({
                        title: editingBlog.title,
                        categoryId: editingBlog.categoryId,
                        categoryName: catName,
                        content: editingBlog.content,
                        reference: editingBlog.reference,
                        difficulty: 'intermediate',
                      })
                    );
                  }}
                  className="rounded-lg border border-[#14533C] px-3 py-1.5 text-xs font-semibold text-[#14533C] dark:border-[#6EE7B7] dark:text-[#6EE7B7] cursor-pointer"
                >
                  ব্লগ থেকে অটো-কুইজ প্রশ্ন প্রিভিউ / তৈরি করুন
                </button>
              </div>

              {blogQuizDraft && (
                <div className="mt-3 space-y-2 rounded-lg border border-[#14533C]/30 bg-[#F4F9F6] p-3.5 dark:bg-[#0E221B]">
                  <input
                    type="text"
                    value={blogQuizDraft.bn.question}
                    onChange={(e) =>
                      setBlogQuizDraft({
                        ...blogQuizDraft,
                        bn: { ...blogQuizDraft.bn, question: e.target.value },
                      })
                    }
                    className="w-full rounded border border-[#D8D4C8] bg-white px-2.5 py-1.5 text-xs dark:border-[#2A3A33] dark:bg-[#131C19]"
                  />
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {[0, 1, 2, 3].map((optIdx) => (
                      <div key={optIdx} className="flex items-center gap-1.5">
                        <input
                          type="radio"
                          name="admin-blog-quiz-correct"
                          checked={blogQuizDraft.correctIndex === optIdx}
                          onChange={() =>
                            setBlogQuizDraft({ ...blogQuizDraft, correctIndex: optIdx })
                          }
                        />
                        <input
                          type="text"
                          value={blogQuizDraft.bn.options[optIdx]}
                          onChange={(e) => {
                            const nextOpts = [...blogQuizDraft.bn.options] as [
                              string,
                              string,
                              string,
                              string,
                            ];
                            nextOpts[optIdx] = e.target.value;
                            setBlogQuizDraft({
                              ...blogQuizDraft,
                              bn: { ...blogQuizDraft.bn, options: nextOpts },
                            });
                          }}
                          className="flex-1 rounded border border-[#D8D4C8] bg-white px-2 py-1 text-xs dark:border-[#2A3A33] dark:bg-[#131C19]"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingBlog(null);
                    setBlogQuizDraft(null);
                  }}
                  className="rounded-lg border border-[#D8D4C8] px-4 py-2 text-xs cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="button"
                  onClick={handleSaveBlogWithAutoQuiz}
                  disabled={busy}
                  className="rounded-lg bg-[#14533C] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                >
                  ব্লগ ও অটো-কুইজ সেভ করুন
                </button>
              </div>
            </div>
          )}

          <div className="space-y-2.5">
            {blogs.map((blog) => {
              const catName =
                categories.find((c) => c.id === blog.categoryId)?.bn.name ?? blog.categoryId;
              return (
                <div
                  key={blog.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-[#E4E1D8] bg-white p-4 dark:border-[#23312B] dark:bg-[#131C19] sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <p className="font-mono-num text-[11px] text-[#526059]">
                      {blog.id} · {catName} · লেখক: {blog.authorName} · সংযুক্ত কুইজ:{' '}
                      {blog.linkedQuestionIds?.length ?? 0}টি
                    </p>
                    <h3 className="mt-0.5 text-sm font-semibold text-[#17201C] dark:text-[#EDF2EF]">
                      {blog.title}
                    </h3>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingBlogIsEdit(true);
                        setEditingBlog(blog);
                        setBlogQuizDraft(null);
                      }}
                      className="rounded-md border border-[#D8D4C8] px-3 py-1.5 text-xs font-medium cursor-pointer"
                    >
                      সম্পাদনা
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteBlogFromDb(blog)}
                      className="rounded-md border border-[#DC2626]/30 px-2.5 py-1.5 text-xs text-[#DC2626] cursor-pointer"
                      aria-label="ব্লগ মুছুন"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 5: 1ST/2ND/3RD REWARDS, LEADERBOARD & ACCESS */}
      {activeTab === 'rewards' && (
        <div className="mt-6 space-y-6">
          <div className="rounded-xl border border-[#E4E1D8] bg-white p-6 dark:border-[#23312B] dark:bg-[#131C19]">
            <h2 className="text-base font-semibold text-[#17201C] dark:text-[#EDF2EF]">
              সর্বোচ্চ উত্তরদাতাদের উপহার (১ম, ২য়, ৩য় স্থান)
            </h2>

            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
              {draftSettings.rewards.map((tier, idx) => (
                <div
                  key={tier.rank}
                  className="space-y-2 rounded-xl border border-[#E4E1D8] bg-[#FAF9F6] p-4 dark:border-[#23312B] dark:bg-[#0D1311]"
                >
                  <p className="font-mono-num text-xs font-semibold text-[#14533C] dark:text-[#6EE7B7]">
                    স্থান #{tier.rank}
                  </p>
                  <input
                    type="text"
                    placeholder="স্থানের শিরোনাম"
                    value={tier.titleBn}
                    onChange={(e) => {
                      const next = [...draftSettings.rewards] as SiteSettings['rewards'];
                      next[idx] = { ...tier, titleBn: e.target.value };
                      setDraftSettings({ ...draftSettings, rewards: next });
                    }}
                    className="w-full rounded-lg border border-[#D8D4C8] bg-white px-2.5 py-1.5 text-xs dark:border-[#2A3A33] dark:bg-[#131C19]"
                  />
                  <input
                    type="text"
                    placeholder="উপহার বা সম্মাননা"
                    value={tier.prizeBn}
                    onChange={(e) => {
                      const next = [...draftSettings.rewards] as SiteSettings['rewards'];
                      next[idx] = { ...tier, prizeBn: e.target.value };
                      setDraftSettings({ ...draftSettings, rewards: next });
                    }}
                    className="w-full rounded-lg border border-[#D8D4C8] bg-white px-2.5 py-1.5 text-xs dark:border-[#2A3A33] dark:bg-[#131C19]"
                  />
                  <textarea
                    rows={2}
                    placeholder="পুরস্কারের বিবরণ"
                    value={tier.descBn}
                    onChange={(e) => {
                      const next = [...draftSettings.rewards] as SiteSettings['rewards'];
                      next[idx] = { ...tier, descBn: e.target.value };
                      setDraftSettings({ ...draftSettings, rewards: next });
                    }}
                    className="w-full rounded-lg border border-[#D8D4C8] bg-white px-2.5 py-1.5 text-xs dark:border-[#2A3A33] dark:bg-[#131C19]"
                  />
                </div>
              ))}
            </div>

            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={handleSaveSettings}
                disabled={busy}
                className="inline-flex items-center gap-2 rounded-lg bg-[#14533C] px-5 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                <Save className="h-4 w-4" aria-hidden="true" />
                <span>পুরস্কার তালিকা সেভ করুন</span>
              </button>
            </div>
          </div>

          {/* Leaderboard Moderation */}
          <div className="rounded-xl border border-[#E4E1D8] bg-white p-6 dark:border-[#23312B] dark:bg-[#131C19]">
            <h2 className="text-base font-semibold text-[#17201C] dark:text-[#EDF2EF]">
              লিডারবোর্ড ব্যবস্থাপনা
            </h2>
            <div className="mt-3 space-y-2">
              {leaderboard.length === 0 ? (
                <p className="text-xs text-[#526059]">
                  ফায়ারবেসে কোনো স্কোর নেই।
                </p>
              ) : (
                leaderboard.slice(0, 20).map((entry, idx) => (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between rounded-lg border border-[#EEECE5] px-3 py-2 text-xs dark:border-[#1E2A25]"
                  >
                    <div>
                      <span className="font-mono-num font-semibold">#{idx + 1}</span>{' '}
                      <span className="font-semibold">{entry.name}</span> ·{' '}
                      <span className="text-[#526059]">{entry.institution || '—'}</span> ·{' '}
                      <span className="font-mono-num font-semibold text-[#14533C]">
                        {entry.score} ({entry.accuracy}%)
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteLeaderboardEntryFromDb(entry.id)}
                      className="text-[#DC2626] hover:underline cursor-pointer"
                      aria-label="লিডারবোর্ড এন্ট্রি মুছুন"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Add Extra Admin */}
          <div className="rounded-xl border border-[#E4E1D8] bg-white p-6 dark:border-[#23312B] dark:bg-[#131C19]">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Database className="h-4 w-4 text-[#14533C]" aria-hidden="true" />
              <span>অতিরিক্ত অ্যাডমিন যুক্ত করুন</span>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <input
                type="text"
                placeholder="ফায়ারবেস ইউজার আইডি (UID)"
                value={newAdminUid}
                onChange={(e) => setNewAdminUid(e.target.value)}
                className="flex-1 min-w-[180px] rounded-lg border border-[#D8D4C8] bg-[#FAF9F6] px-3 py-2 text-xs dark:border-[#2A3A33] dark:bg-[#0D1311]"
              />
              <input
                type="email"
                placeholder="গুগল ইমেইল ঠিকানা"
                value={newAdminEmail}
                onChange={(e) => setNewAdminEmail(e.target.value)}
                className="flex-1 min-w-[180px] rounded-lg border border-[#D8D4C8] bg-[#FAF9F6] px-3 py-2 text-xs dark:border-[#2A3A33] dark:bg-[#0D1311]"
              />
              <button
                type="button"
                onClick={async () => {
                  if (!newAdminUid.trim() || !newAdminEmail.trim()) return;
                  await addAdminUidToDb(newAdminUid.trim(), newAdminEmail.trim());
                  setNewAdminUid('');
                  setNewAdminEmail('');
                  flashStatus('ok', 'নতুন অ্যাডমিন যুক্ত হয়েছে!');
                }}
                className="rounded-lg bg-[#14533C] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                যুক্ত করুন
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
