import { LogIn, LogOut, Moon, Sun, Volume2, VolumeX } from 'lucide-react';
import { User } from 'firebase/auth';
import { Language, ThemeMode } from '../types';
import { UI_TEXT } from '../data/translations';

interface PreferencesBarProps {
  language: Language;
  theme: ThemeMode;
  soundEnabled: boolean;
  currentUser: User | null;
  authBusy: boolean;
  onToggleTheme: () => void;
  onToggleSound: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
}

export function PreferencesBar({
  language,
  theme,
  soundEnabled,
  currentUser,
  authBusy,
  onToggleTheme,
  onToggleSound,
  onSignIn,
  onSignOut,
}: PreferencesBarProps) {
  const t = UI_TEXT[language];

  return (
    <div className="no-print mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 pt-5 sm:px-6">
      <p className="text-xs font-medium text-[#526059] dark:text-[#9CAEA6]">
        সবার জন্য উন্মুক্ত বাংলা জ্ঞানচর্চা পোর্টাল
      </p>

      <div className="flex flex-wrap items-center gap-2">
        {currentUser ? (
          <div className="inline-flex items-center gap-2 rounded-lg border border-[#14533C]/30 bg-[#ECFDF5] px-3 py-1.5 text-xs font-medium text-[#14533C] dark:border-[#10B981]/30 dark:bg-[#0E2920] dark:text-[#6EE7B7]">
            <span className="max-w-[160px] truncate">
              {currentUser.email || currentUser.displayName}
            </span>
            <button
              type="button"
              onClick={onSignOut}
              disabled={authBusy}
              aria-label="জিমেইল লগআউট"
              className="inline-flex items-center gap-1 border-l border-[#14533C]/20 pl-2 font-semibold hover:underline dark:border-[#10B981]/25 cursor-pointer"
            >
              <LogOut className="h-3 w-3" aria-hidden="true" />
              <span>লগআউট</span>
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={onSignIn}
            disabled={authBusy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#14533C]/35 bg-white px-3 py-1.5 text-xs font-semibold text-[#14533C] transition-colors hover:bg-[#ECFDF5] dark:border-[#10B981]/40 dark:bg-[#141D1A] dark:text-[#6EE7B7] dark:hover:bg-[#1C2824] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
            <span>জিমেইল লগইন</span>
          </button>
        )}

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
      </div>
    </div>
  );
}
