export type Language = 'bn' | 'en';

export type ThemeMode = 'light' | 'dark';

export type CategoryId = string;

export type Difficulty = 'beginner' | 'intermediate' | 'scholar';

export type QuizMode = 'timed' | 'relaxed';

export type AppView = 'home' | 'quiz' | 'summary' | 'study' | 'leaderboard' | 'about' | 'admin';

export interface LocalizedQuestionContent {
  question: string;
  options: [string, string, string, string];
  explanation: string;
  hint: string;
  reference: string;
}

export interface QuizQuestion {
  id: string;
  categoryId: CategoryId;
  difficulty: Difficulty;
  correctIndex: number;
  active?: boolean;
  bn: LocalizedQuestionContent;
  en: LocalizedQuestionContent;
}

export interface CategoryMeta {
  id: string;
  order?: number;
  active?: boolean;
  bn: {
    name: string;
    subtitle: string;
    description: string;
  };
  en: {
    name: string;
    subtitle: string;
    description: string;
  };
}

export interface NavLabels {
  home: string;
  study: string;
  leaderboard: string;
  about: string;
  startQuiz: string;
}

export interface RewardTier {
  rank: 1 | 2 | 3;
  titleBn: string;
  titleEn: string;
  prizeBn: string;
  prizeEn: string;
  descBn: string;
  descEn: string;
}

export interface SiteSettings {
  brandBn: string;
  brandEn: string;
  navLabelsBn: NavLabels;
  navLabelsEn: NavLabels;
  heroKickerBn: string;
  heroKickerEn: string;
  heroTitleBn: string;
  heroTitleEn: string;
  heroSubtitleBn: string;
  heroSubtitleEn: string;
  footerCopyrightBn: string;
  footerCopyrightEn: string;
  footerAttributionName: string;
  footerAttributionUrl: string;
  footerContactNoteBn: string;
  footerContactNoteEn: string;
  rewards: [RewardTier, RewardTier, RewardTier];
}

export interface HeroSlide {
  id: string;
  order: number;
  active: boolean;
  imageUrl: string;
  actionType: 'quiz' | 'study' | 'leaderboard';
  actionCategoryId?: string;
  bn: {
    kicker: string;
    title: string;
    subtitle: string;
    ctaLabel: string;
  };
  en: {
    kicker: string;
    title: string;
    subtitle: string;
    ctaLabel: string;
  };
}

export interface LearnerProfile {
  name: string;
  age: string;
  institution: string;
}

export interface QuizConfig {
  categoryId: CategoryId | 'all';
  difficulty: Difficulty | 'all';
  questionCount: number;
  mode: QuizMode;
}

export interface AnsweredRecord {
  question: QuizQuestion;
  selectedIndex: number; // -1 if timed out
  isCorrect: boolean;
  timeSpentSeconds: number;
  usedHint: boolean;
}

export interface LeaderboardEntry {
  id: string;
  uid?: string;
  name: string;
  age: string;
  institution: string;
  score: number;
  maxScore: number;
  accuracy: number;
  categoryId: CategoryId | 'all';
  mode: QuizMode;
  difficulty: Difficulty | 'all';
  dateIso: string;
}

export interface CategoryMasteryStats {
  answered: number;
  correct: number;
}

export type MasteryMap = Record<string, CategoryMasteryStats>;
