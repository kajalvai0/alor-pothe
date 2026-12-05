import { Moon, Shield, Sun, Volume2, VolumeX } from 'lucide-react';
import { AppView, Language, ThemeMode } from '../types';
import { UI_TEXT } from '../data/translations';

interface PreferencesBarProps {
  language: Language;
  theme: ThemeMode;
  soundEnabled: boolean;
  activeView: AppView;
  onToggleTheme: () => void;
  onToggleSound: () => void;
  onOpenAdmin: () => void;
}

export function PreferencesBar({
  language,
  theme,
  soundEnabled,
  activeView,
  onToggleTheme,
  onToggleSound,
  onOpenAdmin,
}: PreferencesBarProps) {
  const t = UI_TEXT[language];

  return (
    <div className="no-print mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 pt-5 sm:px-6">
      <p className="text-xs font-medium text-[#526059] dark:text-[#9CAEA6]">
        সবার জন্য উন্মুক্ত বাংলা জ্ঞানচর্চা পোর্টাল
      </p>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onToggleSound}
          aria-pressed={soundEnabled}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E1D8] bg-white px-3 py-1.5 text-xs font-medium text-[#37433E] transition-colors hover:bg-[#F1EFE9] dark:border-[#23312B] dark:bg-[#141D1A] dark:text-[#C5D1CC] dark:hover:bg-[#1C2824] whitespace-nowrap shrink-0 cursor-pointer"
        >
          {soundEnabled ? (
            <Volume2 className="h-3.5 w-3.5 text-[#14533C] dark:text-[#6EE7B7]" aria-hidden="true" />
          ) : (
            <VolumeX className="h-3.5 w-3.5 text-[#7A857F]" aria-hidden="true" />
          )}
          <span>{soundEnabled ? t.soundOn : t.soundOff}</span>
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? t.lightMode : t.darkMode}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E1D8] bg-white px-3 py-1.5 text-xs font-medium text-[#37433E] transition-colors hover:bg-[#F1EFE9] dark:border-[#23312B] dark:bg-[#141D1A] dark:text-[#C5D1CC] dark:hover:bg-[#1C2824] whitespace-nowrap shrink-0 cursor-pointer"
        >
          {theme === 'dark' ? (
            <>
              <Sun className="h-3.5 w-3.5 text-[#FBBF24]" aria-hidden="true" />
              <span>{t.lightMode}</span>
            </>
          ) : (
            <>
              <Moon className="h-3.5 w-3.5 text-[#14533C]" aria-hidden="true" />
              <span>{t.darkMode}</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onOpenAdmin}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeView === 'admin'
              ? 'border-[#14533C] bg-[#14533C] text-white dark:border-[#10B981] dark:bg-[#10B981] dark:text-[#081C15]'
              : 'border-[#E4E1D8] bg-white text-[#37433E] hover:bg-[#F1EFE9] dark:border-[#23312B] dark:bg-[#141D1A] dark:text-[#C5D1CC] dark:hover:bg-[#1C2824]'
          }`}
        >
          <Shield className="h-3.5 w-3.5" aria-hidden="true" />
          <span>অ্যাডমিন</span>
        </button>
      </div>
    </div>
  );
}
