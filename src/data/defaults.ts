import { HeroSlide, SiteSettings } from '../types';

export const AVAILABLE_MEDIA_ASSETS = [
  {
    id: 'slide-manuscript',
    labelBn: 'স্বর্ণাক্ষর পাণ্ডুলিপি',
    labelEn: 'Illuminated Manuscript',
    url: '/src/assets/images/slide_calligraphy_wisdom_1796082201687.jpg',
  },
  {
    id: 'slide-astrolabe',
    labelBn: 'স্বর্ণযুগের জ্যোতির্বিজ্ঞান',
    labelEn: 'Golden Age Astrolabe',
    url: '/src/assets/images/slide_golden_age_science_1796082201516.jpg',
  },
  {
    id: 'slide-lanterns',
    labelBn: 'স্থাপত্য ও সম্প্রীতির প্রদীপ',
    labelEn: 'Courtyard Lanterns',
    url: '/src/assets/images/slide_unity_lanterns_1796082201886.jpg',
  },
  {
    id: 'hero-courtyard',
    labelBn: 'ইসলামী খিলান প্রাঙ্গণ',
    labelEn: 'Sunlit Courtyard Arch',
    url: '/src/assets/images/hero_courtyard_arch_1796080747189.jpg',
  },
  {
    id: 'study-compass',
    labelBn: 'পাঠাগার ও কম্পাস',
    labelEn: 'Scholar Study Desk',
    url: '/src/assets/images/scholar_compass_stilllife_1796080748392.jpg',
  },
];

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  brandBn: 'আলোর পথে সফর',
  brandEn: 'Alor Pothe Sofor',
  navLabelsBn: {
    home: 'হোম',
    study: 'পাঠাগার',
    leaderboard: 'লিডারবোর্ড',
    about: 'সম্পর্কে',
    startQuiz: 'কুইজ শুরু',
  },
  navLabelsEn: {
    home: 'Home',
    study: 'Study Library',
    leaderboard: 'Leaderboard',
    about: 'About',
    startQuiz: 'Start Quiz',
  },
  heroKickerBn: 'সার্বজনীন জ্ঞান ও নৈতিকতা প্ল্যাটফর্ম',
  heroKickerEn: 'Universal Knowledge & Ethics Platform',
  heroTitleBn: 'জ্ঞানের আলোয় নিজেকে গড়ে তোলার একটি সার্বজনীন যাত্রা',
  heroTitleEn: 'A universal journey into wisdom, heritage, and light',
  heroSubtitleBn:
    'কুরআন, সীরাহ, বিজ্ঞান ও স্বর্ণযুগ, বিশ্বসভ্যতা এবং সার্বজনীন মানবিক মূল্যবোধ নিয়ে সম্পূর্ণ বাংলায় কুইজ, ফ্ল্যাশকার্ড পাঠাগার এবং তাৎক্ষণিক ডাউনলোডযোগ্য সনদ।',
  heroSubtitleEn:
    'Explore Quranic guidance, Prophetic Seerah, the Islamic Golden Age of science, world civilization, and shared human ethics in both Bangla and English—complete with flashcards and downloadable certificates.',
  footerCopyrightBn: 'সর্বস্বত্ব সংরক্ষিত। মূল প্রজেক্ট অনুপ্রেরণা:',
  footerCopyrightEn: 'All rights reserved. Original project by',
  footerAttributionName: '@RSTSBD',
  footerAttributionUrl: 'https://x.com/RSTSBD',
  footerContactNoteBn: 'উন্মুক্ত ও সার্বজনীন জ্ঞানচর্চা পোর্টাল',
  footerContactNoteEn: 'Open & Universal Learning Portal',
  rewards: [
    {
      rank: 1,
      titleBn: 'প্রথম স্থান (১ম)',
      titleEn: '1st Place Champion',
      prizeBn: 'বিশেষ স্বর্ণ-সম্মাননা সনদ ও কুরআন-হাদিস গ্রন্থসংগ্রহ',
      prizeEn: 'Gold Honor Crest & Classical Heritage Book Collection',
      descBn: 'সর্বোচ্চ স্কোর অর্জনকারীর জন্য প্রধান সম্মাননা ও বিশেষ উপহার।',
      descEn: 'Awarded to the highest-scoring scholar on the seasonal board.',
    },
    {
      rank: 2,
      titleBn: 'দ্বিতীয় স্থান (২য়)',
      titleEn: '2nd Place Laureate',
      prizeBn: 'রৌপ্য-সম্মাননা সনদ ও নির্বাচিত সীরাহ-ইতিহাস গ্রন্থ',
      prizeEn: 'Silver Honor Certificate & Selected Seerah History Set',
      descBn: 'দ্বিতীয় সর্বোচ্চ উত্তরদাতার জন্য বিশেষ প্রেরণামূলক পুরস্কার।',
      descEn: 'Recognizing outstanding accuracy and consistent dedication.',
    },
    {
      rank: 3,
      titleBn: 'তৃতীয় স্থান (৩য়)',
      titleEn: '3rd Place Achiever',
      prizeBn: 'ব্রোঞ্জ প্রশংসাপত্র ও ইসলামী বিজ্ঞান স্মারক সংকলন',
      prizeEn: 'Bronze Merit Certificate & Golden Age Science Compendium',
      descBn: 'তৃতীয় সর্বোচ্চ স্কোরারকে জ্ঞানান্বেষণের স্বীকৃতিস্বরূপ উপহার।',
      descEn: 'Celebrating curiosity, mastery, and steady scholarly growth.',
    },
  ],
};

export const DEFAULT_SLIDES: HeroSlide[] = [
  {
    id: 'slide-1',
    order: 1,
    active: true,
    imageUrl: '/src/assets/images/slide_calligraphy_wisdom_1796082201687.jpg',
    actionType: 'quiz',
    actionCategoryId: 'quran',
    bn: {
      kicker: 'আকর্ষণীয় জ্ঞান সফর · পর্ব ০১',
      title: 'কুরআন, সীরাহ ও সার্বজনীন মানবিক শিক্ষার আলোকিত পাঠশালা',
      subtitle: 'সম্পূর্ণ বাংলায় ব্যাখ্যা ও মূল সূত্রসহ প্রতিটি প্রশ্ন অনুশীলন করুন এবং নিজের অগ্রগতি যাচাই করুন।',
      ctaLabel: 'এখনই কুইজে অংশ নিন',
    },
    en: {
      kicker: 'Featured Journey · Chapter 01',
      title: 'An illuminated gateway to Quranic wisdom & universal ethics',
      subtitle: 'Practice verified bilingual questions with explanations and classical references, and earn a downloadable certificate.',
      ctaLabel: 'Start Assessment',
    },
  },
  {
    id: 'slide-2',
    order: 2,
    active: true,
    imageUrl: '/src/assets/images/slide_golden_age_science_1796082201516.jpg',
    actionType: 'study',
    actionCategoryId: 'science',
    bn: {
      kicker: 'বিজ্ঞান ও স্বর্ণযুগ · পর্ব ০২',
      title: 'আল-খারিজমি, ইবন সিনা ও মরিয়ম আল-আসতুরলাবির বৈজ্ঞানিক উত্তরাধিকার',
      subtitle: 'বীজগণিত, আলোকবিজ্ঞান, চিকিৎসা ও জ্যোতির্বিজ্ঞানের স্বর্ণযুগ ঘুরে দেখুন আমাদের ফ্ল্যাশকার্ড পাঠাগারে।',
      ctaLabel: 'পাঠাগার দেখুন',
    },
    en: {
      kicker: 'Golden Age Science · Chapter 02',
      title: 'Discover the scientific legacy of Al-Khwarizmi & Ibn al-Haytham',
      subtitle: 'Explore algebra, optics, astronomy, and early universities at your own pace in the Study Library.',
      ctaLabel: 'Open Study Library',
    },
  },
  {
    id: 'slide-3',
    order: 3,
    active: true,
    imageUrl: '/src/assets/images/slide_unity_lanterns_1796082201886.jpg',
    actionType: 'leaderboard',
    actionCategoryId: 'all',
    bn: {
      kicker: 'সেরা উত্তরদাতাদের সম্মাননা · পর্ব ০৩',
      title: '১ম, ২য় ও ৩য় স্থানের জন্য বিশেষ পুরস্কার ও মেধা তালিকা',
      subtitle: 'সর্বোচ্চ স্কোর অর্জন করে ফাস্ট, সেকেন্ড ও থার্ড পুরস্কারের তালিকায় আপনার নাম যুক্ত করুন।',
      ctaLabel: 'পুরস্কার ও লিডারবোর্ড',
    },
    en: {
      kicker: 'Top Scorers & Prizes · Chapter 03',
      title: 'Compete for 1st, 2nd & 3rd place honors on the global board',
      subtitle: 'Track mastery across every domain and view the seasonal prize tiers awarded to top learners.',
      ctaLabel: 'View Prizes & Board',
    },
  },
];
