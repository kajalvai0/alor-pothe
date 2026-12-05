import { Language } from '../types';
import { UI_TEXT } from '../data/translations';

interface AboutViewProps {
  language: Language;
  onStartQuiz: () => void;
}

export function AboutView({ language, onStartQuiz }: AboutViewProps) {
  const t = UI_TEXT[language];

  const pillars = [
    {
      num: '০১',
      title: 'সবার জন্য উন্মুক্ত ও সহজবোধ্য বাংলা পোর্টাল',
      desc: 'সহজবোধ্য বাংলা ভাষায় ব্যাখ্যা, কীবোর্ড নেভিগেশন এবং আরামদায়ক লাইট ও ডার্ক থিম রয়েছে, যাতে শিক্ষার্থী, শিক্ষক ও পরিবার একসাথে শিখতে পারেন।',
    },
    {
      num: '০২',
      title: 'ধর্মীয় ঐতিহ্য, বিজ্ঞান ও সার্বজনীন নীতি',
      desc: 'কুরআন ও সীরাহর পাশাপাশি মুসলিম স্বর্ণযুগের বিজ্ঞান (আল-খারিজমি, ইবন সিনা, ইবনুল হাইসাম), বিশ্বসভ্যতা ও পরিবেশ-সহমর্মিতার সার্বজনীন মানবিক শিক্ষা যুক্ত করা হয়েছে।',
    },
    {
      num: '০৩',
      title: 'স্বচ্ছন্দ পাঠাগার ও বাস্তব সনদ',
      desc: 'সময়সীমাহীন ফ্ল্যাশকার্ড পাঠাগার, ওয়েব অডিও সাউন্ড, কীবোর্ড শর্টকাট, ডার্ক মোড এবং সরাসরি সম্মাননা সনদ ডাউনলোড ও প্রিন্ট সুবিধা যুক্ত করা হয়েছে।',
    },
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 pb-16 pt-6 sm:px-6">
      <div className="rounded-xl border border-[#E4E1D8] bg-white p-6 dark:border-[#23312B] dark:bg-[#131C19] sm:p-8">
        <h1 className="font-display text-2xl font-semibold text-[#17201C] dark:text-[#EDF2EF] sm:text-3xl">
          {t.aboutTitle}
        </h1>
        <p className="mt-2 text-base leading-relaxed text-[#4A5751] dark:text-[#A9B8B1]">
          {t.aboutSubtitle}
        </p>

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
          {pillars.map((item) => (
            <div
              key={item.num}
              className="border-t border-[#E4E1D8] pt-4 dark:border-[#23312B]"
            >
              <p className="font-mono-num text-xs font-semibold text-[#14533C] dark:text-[#6EE7B7]">
                {item.num}
              </p>
              <h2 className="mt-1.5 text-base font-semibold text-[#17201C] dark:text-[#EDF2EF]">
                {item.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#4A5751] dark:text-[#A9B8B1]">
                {item.desc}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#E4E1D8] pt-6 dark:border-[#23312B]">
          <p className="text-xs text-[#526059] dark:text-[#9CAEA6]">
            কীবোর্ড ব্যবহারকারীদের জন্য: উত্তর দিতে ১–৪ চাপুন এবং পরবর্তী প্রশ্নের জন্য এন্টার চাপুন।
          </p>
          <button
            type="button"
            onClick={onStartQuiz}
            className="rounded-lg bg-[#14533C] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0F422F] dark:bg-[#10B981] dark:text-[#081C15] whitespace-nowrap cursor-pointer"
          >
            {t.startQuizBtn}
          </button>
        </div>
      </div>
    </div>
  );
}
