import { AppView, Language, SiteSettings } from '../types';

interface HeaderProps {
  language: Language;
  activeView: AppView;
  siteSettings: SiteSettings;
  onNavigate: (view: AppView) => void;
  onQuickStart: () => void;
}

export function Header({
  language,
  activeView,
  siteSettings,
  onNavigate,
  onQuickStart,
}: HeaderProps) {
  const brand = siteSettings.brandBn;
  const navLabels = siteSettings.navLabelsBn;

  const navItems: { id: AppView; label: string }[] = [
    { id: 'home', label: navLabels.home },
    { id: 'study', label: navLabels.study },
    { id: 'blog', label: navLabels.blog || 'ব্লগ' },
    { id: 'leaderboard', label: navLabels.leaderboard },
    { id: 'about', label: navLabels.about },
  ];

  return (
    <header className="no-print sticky top-0 z-30 border-b border-[#E4E1D8] bg-[#F8F7F4]/95 backdrop-blur-sm dark:border-[#1E2A25] dark:bg-[#0D1311]/95">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="font-display text-lg font-semibold tracking-tight text-[#14533C] dark:text-[#6EE7B7] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14533C] rounded-sm"
        >
          {brand}
        </button>

        {/* Zone 2: 4 clean single-line text navigation links */}
        <nav className="hidden md:flex items-center gap-6" aria-label="মূল নেভিগেশন">
          {navItems.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer pb-0.5 border-b-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14533C] ${
                  isActive
                    ? 'border-[#14533C] text-[#17201C] dark:border-[#6EE7B7] dark:text-[#EDF2EF]'
                    : 'border-transparent text-[#526059] hover:text-[#17201C] hover:border-[#C5C0B2] dark:text-[#9CAEA6] dark:hover:text-[#EDF2EF]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onQuickStart}
            className="rounded-lg bg-[#14533C] px-4 py-2 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-[#0F422F] dark:bg-[#10B981] dark:text-[#081C15] dark:hover:bg-[#34D399] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#14533C]"
          >
            {navLabels.startQuiz}
          </button>
        </div>
      </div>

      {/* Mobile secondary compact single-line nav row */}
      <nav
        className="flex md:hidden items-center justify-around border-t border-[#E4E1D8] px-2 py-2 dark:border-[#1E2A25]"
        aria-label="মোবাইল নেভিগেশন"
      >
        {navItems.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`px-2 py-1 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer rounded ${
                isActive
                  ? 'text-[#14533C] font-semibold dark:text-[#6EE7B7]'
                  : 'text-[#526059] dark:text-[#9CAEA6]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
