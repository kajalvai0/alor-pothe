import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import {
  CategoryMeta,
  HeroSlide,
  LeaderboardEntry,
  QuizQuestion,
  SiteSettings,
} from '../types';
import { DEFAULT_SITE_SETTINGS, DEFAULT_SLIDES } from '../data/defaults';
import { CATEGORIES as DEFAULT_CATEGORIES } from '../data/translations';
import { QUESTIONS as DEFAULT_QUESTIONS } from '../data/questions';

// Clamp strings to strictly respect firebase-blueprint.json & firestore.rules max lengths
function clampStr(val: string | undefined | null, maxLen: number): string {
  return (val ?? '').trim().slice(0, maxLen);
}

export function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 100);
  return cleaned || `item-${Date.now()}`;
}

export function subscribeSiteSettings(
  onData: (settings: SiteSettings, existsInDb: boolean) => void
): () => void {
  const ref = doc(db, 'site_settings', 'main');
  return onSnapshot(
    ref,
    (snap) => {
      if (snap.exists()) {
        const raw = snap.data() as Partial<SiteSettings>;
        const merged: SiteSettings = {
          ...DEFAULT_SITE_SETTINGS,
          ...raw,
          navLabelsBn: { ...DEFAULT_SITE_SETTINGS.navLabelsBn, ...(raw.navLabelsBn ?? {}) },
          navLabelsEn: { ...DEFAULT_SITE_SETTINGS.navLabelsEn, ...(raw.navLabelsEn ?? {}) },
          rewards:
            Array.isArray(raw.rewards) && raw.rewards.length === 3
              ? (raw.rewards as SiteSettings['rewards'])
              : DEFAULT_SITE_SETTINGS.rewards,
        };
        onData(merged, true);
      } else {
        onData(DEFAULT_SITE_SETTINGS, false);
      }
    },
    (error) => {
      console.warn('Site settings listener warning:', error);
      onData(DEFAULT_SITE_SETTINGS, false);
    }
  );
}

export function subscribeSlides(onData: (slides: HeroSlide[], existsInDb: boolean) => void): () => void {
  const q = query(collection(db, 'slides'), orderBy('order', 'asc'));
  return onSnapshot(
    q,
    (snap) => {
      if (!snap.empty) {
        const list: HeroSlide[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<HeroSlide, 'id'>),
        }));
        onData(list, true);
      } else {
        onData(DEFAULT_SLIDES, false);
      }
    },
    (error) => {
      console.warn('Slides listener warning:', error);
      onData(DEFAULT_SLIDES, false);
    }
  );
}

export function subscribeCategories(
  onData: (categories: CategoryMeta[], existsInDb: boolean) => void
): () => void {
  const q = query(collection(db, 'categories'), orderBy('order', 'asc'));
  return onSnapshot(
    q,
    (snap) => {
      if (!snap.empty) {
        const list: CategoryMeta[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CategoryMeta, 'id'>),
        }));
        onData(list, true);
      } else {
        onData(
          DEFAULT_CATEGORIES.map((c, idx) => ({ ...c, order: idx + 1, active: true })),
          false
        );
      }
    },
    (error) => {
      console.warn('Categories listener warning:', error);
      onData(
        DEFAULT_CATEGORIES.map((c, idx) => ({ ...c, order: idx + 1, active: true })),
        false
      );
    }
  );
}

export function subscribeQuestions(
  onData: (questions: QuizQuestion[], existsInDb: boolean) => void
): () => void {
  const colRef = collection(db, 'questions');
  return onSnapshot(
    colRef,
    (snap) => {
      if (!snap.empty) {
        const list: QuizQuestion[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<QuizQuestion, 'id'>),
        }));
        onData(list, true);
      } else {
        onData(
          DEFAULT_QUESTIONS.map((q) => ({ ...q, active: true })),
          false
        );
      }
    },
    (error) => {
      console.warn('Questions listener warning:', error);
      onData(
        DEFAULT_QUESTIONS.map((q) => ({ ...q, active: true })),
        false
      );
    }
  );
}

export function subscribeLeaderboard(
  onData: (entries: LeaderboardEntry[]) => void
): () => void {
  const colRef = collection(db, 'leaderboard');
  return onSnapshot(
    colRef,
    (snap) => {
      const list: LeaderboardEntry[] = snap.docs
        .map((d) => ({
          id: d.id,
          ...(d.data() as Omit<LeaderboardEntry, 'id'>),
        }))
        .sort((a, b) => {
          if (b.score !== a.score) return b.score - a.score;
          return b.accuracy - a.accuracy;
        })
        .slice(0, 50);
      onData(list);
    },
    (error) => {
      console.warn('Leaderboard listener warning:', error);
    }
  );
}

export async function checkIsUserAdmin(uid: string): Promise<boolean> {
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function saveSiteSettingsToDb(settings: SiteSettings): Promise<void> {
  const path = 'site_settings/main';
  const brandBn = clampStr(settings.brandBn, 120) || 'আলোর পথে সফর';
  const navBn = {
    home: clampStr(settings.navLabelsBn.home, 40) || 'হোম',
    study: clampStr(settings.navLabelsBn.study, 40) || 'পাঠাগার',
    leaderboard: clampStr(settings.navLabelsBn.leaderboard, 40) || 'লিডারবোর্ড',
    about: clampStr(settings.navLabelsBn.about, 40) || 'সম্পর্কে',
    startQuiz: clampStr(settings.navLabelsBn.startQuiz, 40) || 'কুইজ শুরু',
  };
  const heroKickerBn = clampStr(settings.heroKickerBn, 160);
  const heroTitleBn = clampStr(settings.heroTitleBn, 240) || DEFAULT_SITE_SETTINGS.heroTitleBn;
  const heroSubtitleBn = clampStr(settings.heroSubtitleBn, 600);
  const footerCopyrightBn = clampStr(settings.footerCopyrightBn, 240);
  const footerContactNoteBn = clampStr(settings.footerContactNoteBn, 240);

  const payload = {
    brandBn,
    brandEn: brandBn,
    navLabelsBn: navBn,
    navLabelsEn: navBn,
    heroKickerBn,
    heroKickerEn: heroKickerBn,
    heroTitleBn,
    heroTitleEn: heroTitleBn,
    heroSubtitleBn,
    heroSubtitleEn: heroSubtitleBn,
    footerCopyrightBn,
    footerCopyrightEn: footerCopyrightBn,
    footerAttributionName: clampStr(settings.footerAttributionName, 80),
    footerAttributionUrl: clampStr(settings.footerAttributionUrl, 240),
    footerContactNoteBn,
    footerContactNoteEn: footerContactNoteBn,
    rewards: settings.rewards.map((r, idx) => {
      const titleBn = clampStr(r.titleBn, 80) || `${idx + 1}ম স্থান`;
      const prizeBn = clampStr(r.prizeBn, 120) || 'সম্মাননা পুরস্কার';
      const descBn = clampStr(r.descBn, 240);
      return {
        rank: (idx + 1) as 1 | 2 | 3,
        titleBn,
        titleEn: titleBn,
        prizeBn,
        prizeEn: prizeBn,
        descBn,
        descEn: descBn,
      };
    }),
    updatedBy: clampStr(auth.currentUser?.uid, 128),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'site_settings', 'main'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveSlideToDb(slide: HeroSlide): Promise<void> {
  const id = sanitizeId(slide.id);
  const path = `slides/${id}`;
  const bnSlide = {
    kicker: clampStr(slide.bn.kicker, 120),
    title: clampStr(slide.bn.title, 180) || 'শিরোনাম',
    subtitle: clampStr(slide.bn.subtitle, 400),
    ctaLabel: clampStr(slide.bn.ctaLabel, 60) || 'দেখুন',
  };
  const payload = {
    order: Math.max(0, Math.min(100, Number(slide.order) || 1)),
    active: Boolean(slide.active),
    imageUrl: clampStr(slide.imageUrl, 500) || DEFAULT_SLIDES[0].imageUrl,
    actionType: slide.actionType,
    actionCategoryId: clampStr(slide.actionCategoryId, 64) || 'all',
    bn: bnSlide,
    en: bnSlide,
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'slides', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteSlideFromDb(slideId: string): Promise<void> {
  const id = sanitizeId(slideId);
  try {
    await deleteDoc(doc(db, 'slides', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `slides/${id}`);
  }
}

export async function saveCategoryToDb(category: CategoryMeta): Promise<void> {
  const id = sanitizeId(category.id);
  const path = `categories/${id}`;
  const bnCat = {
    name: clampStr(category.bn.name, 100) || 'নতুন বিষয়',
    subtitle: clampStr(category.bn.subtitle, 140),
    description: clampStr(category.bn.description, 400),
  };
  const payload = {
    order: Math.max(0, Math.min(200, Number(category.order) || 1)),
    active: category.active !== false,
    bn: bnCat,
    en: bnCat,
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'categories', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCategoryFromDb(categoryId: string): Promise<void> {
  const id = sanitizeId(categoryId);
  try {
    await deleteDoc(doc(db, 'categories', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `categories/${id}`);
  }
}

export async function saveQuestionToDb(q: QuizQuestion): Promise<void> {
  const id = sanitizeId(q.id);
  const path = `questions/${id}`;
  const rawQuestion = clampStr(q.bn.question, 500);
  const bnQuestionText = rawQuestion.length >= 3 ? rawQuestion : 'প্রশ্নাবলি';
  const bnQuestion = {
    question: bnQuestionText,
    options: [
      clampStr(q.bn.options[0], 220) || 'বিকল্প ক',
      clampStr(q.bn.options[1], 220) || 'বিকল্প খ',
      clampStr(q.bn.options[2], 220) || 'বিকল্প গ',
      clampStr(q.bn.options[3], 220) || 'বিকল্প ঘ',
    ],
    explanation: clampStr(q.bn.explanation, 1000),
    hint: clampStr(q.bn.hint, 400),
    reference: clampStr(q.bn.reference, 240),
  };
  const payload = {
    categoryId: sanitizeId(q.categoryId),
    difficulty: q.difficulty,
    correctIndex: Math.max(0, Math.min(3, Math.floor(q.correctIndex))),
    active: q.active !== false,
    bn: bnQuestion,
    en: bnQuestion,
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'questions', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteQuestionFromDb(questionId: string): Promise<void> {
  const id = sanitizeId(questionId);
  try {
    await deleteDoc(doc(db, 'questions', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `questions/${id}`);
  }
}

export async function submitLeaderboardEntryToDb(
  entry: Omit<LeaderboardEntry, 'id' | 'uid'>
): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new Error('লিডারবোর্ডে স্কোর সংরক্ষণের জন্য যাচাইকৃত জিমেইল লগইন আবশ্যক।');
  }
  const id = `score-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const path = `leaderboard/${id}`;
  const payload = {
    uid: clampStr(user.uid, 128),
    name: clampStr(entry.name, 80) || 'জ্ঞান অন্বেষী',
    age: clampStr(entry.age, 32),
    institution: clampStr(entry.institution, 120),
    score: Math.max(0, Math.min(500, Math.round(entry.score))),
    maxScore: Math.max(0, Math.min(500, Math.round(entry.maxScore))),
    accuracy: Math.max(0, Math.min(100, Math.round(entry.accuracy))),
    categoryId: clampStr(entry.categoryId, 64) || 'all',
    mode: 'timed' as const,
    difficulty: entry.difficulty,
    dateIso: clampStr(entry.dateIso, 40) || new Date().toISOString(),
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'leaderboard', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteLeaderboardEntryFromDb(entryId: string): Promise<void> {
  const id = sanitizeId(entryId);
  try {
    await deleteDoc(doc(db, 'leaderboard', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `leaderboard/${id}`);
  }
}

export async function addAdminUidToDb(uid: string, email: string): Promise<void> {
  const cleanUid = sanitizeId(uid);
  const path = `admins/${cleanUid}`;
  try {
    await setDoc(doc(db, 'admins', cleanUid), {
      email: clampStr(email, 160),
      addedBy: clampStr(auth.currentUser?.uid, 128),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function seedDefaultsToFirestore(): Promise<void> {
  try {
    await saveSiteSettingsToDb(DEFAULT_SITE_SETTINGS);

    const batch = writeBatch(db);
    DEFAULT_SLIDES.forEach((s) => {
      batch.set(doc(db, 'slides', sanitizeId(s.id)), {
        order: s.order,
        active: s.active,
        imageUrl: s.imageUrl,
        actionType: s.actionType,
        actionCategoryId: s.actionCategoryId || 'all',
        bn: s.bn,
        en: s.en,
        updatedAt: serverTimestamp(),
      });
    });

    DEFAULT_CATEGORIES.forEach((c, idx) => {
      batch.set(doc(db, 'categories', sanitizeId(c.id)), {
        order: idx + 1,
        active: true,
        bn: c.bn,
        en: c.en,
        updatedAt: serverTimestamp(),
      });
    });

    DEFAULT_QUESTIONS.forEach((q) => {
      batch.set(doc(db, 'questions', sanitizeId(q.id)), {
        categoryId: q.categoryId,
        difficulty: q.difficulty,
        correctIndex: q.correctIndex,
        active: true,
        bn: q.bn,
        en: q.en,
        updatedAt: serverTimestamp(),
      });
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'batch_seed');
  }
}
