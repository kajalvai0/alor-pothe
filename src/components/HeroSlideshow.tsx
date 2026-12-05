import { useEffect, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { HeroSlide, Language } from '../types';

interface HeroSlideshowProps {
  language: Language;
  slides: HeroSlide[];
  onSlideAction: (slide: HeroSlide) => void;
}

export function HeroSlideshow({ language, slides, onSlideAction }: HeroSlideshowProps) {
  const activeSlides = slides.filter((s) => s.active !== false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const safeIndex = activeSlides.length > 0 ? activeIndex % activeSlides.length : 0;

  useEffect(() => {
    if (!isPlaying || activeSlides.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % activeSlides.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [isPlaying, activeSlides.length]);

  if (activeSlides.length === 0) return null;

  const currentSlide = activeSlides[safeIndex];
  const content = currentSlide.bn;

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + activeSlides.length) % activeSlides.length);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % activeSlides.length);
  };

  return (
    <section
      aria-label="প্রদর্শনী স্লাইডশো"
      className="relative overflow-hidden rounded-2xl border border-[#E4E1D8] bg-[#14201B] shadow-sm dark:border-[#23312B]"
    >
      {/* Slide Media Viewport */}
      <div className="relative h-[300px] w-full sm:h-[380px] lg:h-[420px]">
        {activeSlides.map((slide, idx) => {
          const isCurrent = idx === safeIndex;
          const imgFailed = failedImages[slide.id];
          return (
            <div
              key={slide.id}
              aria-hidden={!isCurrent}
              className={`absolute inset-0 transition-opacity duration-700 ${
                isCurrent ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
              }`}
            >
              {!imgFailed ? (
                <img
                  src={slide.imageUrl}
                  alt={slide.bn.title}
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setFailedImages((prev) => ({ ...prev, [slide.id]: true }))
                  }
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="h-full w-full bg-gradient-to-br from-[#14533C] via-[#0F3828] to-[#0A1E16]" />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/15" />
            </div>
          );
        })}

        {/* Slide Copy & Controls Overlay */}
        <div className="relative z-20 flex h-full flex-col justify-between p-5 sm:p-8 lg:p-10">
          {/* Top bar inside slide: index + autoplay toggle */}
          <div className="flex items-center justify-between gap-4">
            <span className="font-mono-num text-xs font-semibold tracking-wider text-[#FDE68A]">
              {String(safeIndex + 1).padStart(2, '0')} / {String(activeSlides.length).padStart(2, '0')}
              {' · '}
              {content.kicker}
            </span>

            {activeSlides.length > 1 && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setIsPlaying((p) => !p)}
                  aria-label={isPlaying ? 'স্লাইডশো থামান' : 'স্লাইডশো চালান'}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-black/45 text-white backdrop-blur-xs transition-colors hover:bg-black/70 cursor-pointer"
                >
                  {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={handlePrev}
                  aria-label="পূর্ববর্তী স্লাইড"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-black/45 text-white backdrop-blur-xs transition-colors hover:bg-black/70 cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  aria-label="পরবর্তী স্লাইড"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-black/45 text-white backdrop-blur-xs transition-colors hover:bg-black/70 cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>

          {/* Bottom Content & CTA */}
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl font-semibold leading-tight text-white sm:text-3xl lg:text-[2.1rem] [text-wrap:balance]">
              {content.title}
            </h2>
            {content.subtitle && (
              <p className="mt-2.5 text-sm leading-relaxed text-white/85 sm:text-base line-clamp-2">
                {content.subtitle}
              </p>
            )}

            <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
              <button
                type="button"
                onClick={() => onSlideAction(currentSlide)}
                className="inline-flex items-center gap-2 rounded-lg bg-[#10B981] px-5 py-2.5 text-xs sm:text-sm font-semibold text-[#062419] transition-colors hover:bg-[#34D399] whitespace-nowrap cursor-pointer"
              >
                <span>{content.ctaLabel}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>

              {activeSlides.length > 1 && (
                <div className="flex items-center gap-1.5" role="tablist" aria-label="স্লাইড তালিকা">
                  {activeSlides.map((slide, idx) => (
                    <button
                      key={slide.id}
                      type="button"
                      role="tab"
                      aria-selected={idx === safeIndex}
                      aria-label={`স্লাইড ${idx + 1}`}
                      onClick={() => setActiveIndex(idx)}
                      className={`h-2 rounded-full transition-all cursor-pointer ${
                        idx === safeIndex ? 'w-7 bg-[#FDE68A]' : 'w-2 bg-white/45 hover:bg-white/75'
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
