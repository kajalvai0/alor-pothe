import { CategoryId, Difficulty, LocalizedQuestionContent } from '../types';

export interface GeneratedQuizDraft {
  categoryId: CategoryId;
  difficulty: Difficulty;
  correctIndex: number;
  bn: LocalizedQuestionContent;
}

const DISTRACTOR_POOLS: Record<string, string[]> = {
  quran: [
    'কেবল বাহ্যিক আনুষ্ঠানিকতা পালন করা',
    'সত্য ও ন্যায়ের বিপরীতে নীরব থাকা',
    'জ্ঞানার্জন থেকে বিরত থাকা',
    'অহংকার ও বিভেদ সৃষ্টি করা',
  ],
  seerah: [
    'বলপ্রয়োগের মাধ্যমে সমাজ পরিচালনা',
    'ভিন্নমত ও সম্প্রদায়ের অধিকার অস্বীকার করা',
    'ব্যক্তিগত প্রতিশোধ গ্রহণ করা',
    'সম্মিলিত পরামর্শ পরিহার করা',
  ],
  history: [
    'প্রাচীন সংস্কৃতি ধ্বংস করা',
    'বিদেশি গ্রন্থ ও জ্ঞান বর্জন করা',
    'নগর পরিকল্পনা থেকে সরে আসা',
    'বাণিজ্য ও শিক্ষা বন্ধ করে দেওয়া',
  ],
  science: [
    'পরীক্ষামূলক পর্যবেক্ষণ সম্পূর্ণ উপেক্ষা করা',
    'কেবল অনুমাননির্ভর তত্ত্ব গ্রহণ করা',
    'গাণিতিক যুক্তি ছাড়া সিদ্ধান্ত নেওয়া',
    'পাঠাগার ও গবেষণা চর্চা সীমিত করা',
  ],
  ethics: [
    'অপচয় ও স্বার্থপরতাকে প্রশ্রয় দেওয়া',
    'প্রতিবেশীর অধিকার উপেক্ষা করা',
    'পরিবেশের ভারসাম্য নষ্ট করা',
    'প্রতিশ্রুতি ভঙ্গ করাকে স্বাভাবিক মনে করা',
  ],
  heritage: [
    'সমাজকল্যাণমূলক ব্যয় বন্ধ করা',
    'স্থাপত্য ও শিল্পকলা থেকে দূরে থাকা',
    'আমানতের অর্থ ব্যক্তিগত কাজে ব্যয় করা',
    'সামাজিক সমতা অস্বীকার করা',
  ],
};

function cleanSentences(content: string): string[] {
  return content
    .split(/[।!?\n]+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 22 && s.length <= 150);
}

function summarizeOption(sentence: string): string {
  const cleaned = sentence.replace(/[“”"']/g, '').trim();
  if (cleaned.length <= 95) return cleaned;
  return `${cleaned.slice(0, 92).trim()}...`;
}

export function generateQuizFromBlog(input: {
  title: string;
  categoryId: CategoryId;
  categoryName: string;
  content: string;
  reference?: string;
  difficulty?: Difficulty;
}): GeneratedQuizDraft {
  const cleanTitle = input.title.trim() || 'নির্বাচিত ব্লগ প্রবন্ধ';
  const sentences = cleanSentences(input.content);
  const keyFact =
    sentences[0] ||
    sentences.find((s) => s.length >= 15) ||
    `${cleanTitle} বিষয়ক মৌলিক জ্ঞান ও নৈতিক শিক্ষা`;
  const contextSentence = sentences[1] || keyFact;

  const correctAnswer = summarizeOption(keyFact);
  const distractors = DISTRACTOR_POOLS[input.categoryId] ?? DISTRACTOR_POOLS.ethics;

  // Pick a deterministic yet varied slot (0..3) so answers aren't always index 0
  const seedSum = cleanTitle.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const correctIndex = seedSum % 4;

  const options: [string, string, string, string] = ['', '', '', ''];
  let dIdx = 0;
  for (let i = 0; i < 4; i++) {
    if (i === correctIndex) {
      options[i] = correctAnswer;
    } else {
      options[i] = distractors[dIdx % distractors.length];
      dIdx++;
    }
  }

  return {
    categoryId: input.categoryId,
    difficulty: input.difficulty ?? 'intermediate',
    correctIndex,
    bn: {
      question: `"${cleanTitle}" প্রবন্ধ অনুযায়ী নিচের কোন তথ্য বা মূল শিক্ষাটি সঠিক?`,
      options,
      explanation: `${contextSentence}। (${input.categoryName} বিষয়ক এই ব্লগ থেকে স্বয়ংক্রিয়ভাবে তৈরি প্রশ্ন)।`,
      hint: `প্রবন্ধটির প্রথম মূল বক্তব্য ও "${input.categoryName}" প্রেক্ষাপট স্মরণ করুন।`,
      reference: input.reference?.trim() || `ব্লগ: ${cleanTitle}`,
    },
  };
}
