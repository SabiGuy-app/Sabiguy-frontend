import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";

export default function AccountSetupCarousel({ cards }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (activeIndex >= cards.length) setActiveIndex(0);
  }, [activeIndex, cards.length]);

  useEffect(() => {
    if (cards.length < 2 || isPaused) return undefined;
    const intervalId = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % cards.length);
    }, 120000);
    return () => window.clearInterval(intervalId);
  }, [cards.length, isPaused]);

  if (cards.length === 0) return null;

  const displayedIndex = Math.min(activeIndex, cards.length - 1);
  const card = cards[displayedIndex];
  const Icon = card.icon;

  const showPrevious = () =>
    setActiveIndex((index) => (index - 1 + cards.length) % cards.length);
  const showNext = () =>
    setActiveIndex((index) => (index + 1) % cards.length);

  return (
    <section
      aria-label="Account setup"
      className="ml-auto w-full max-w-lg rounded-2xl bg-[#176B3A] p-4 text-white shadow-sm sm:p-5"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white/15">
            <Icon size={21} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-white/75">
              Finish setting up your account
            </p>
            <h2 className="mt-0.5 font-semibold">{card.title}</h2>
            <p className="mt-1 text-sm leading-5 text-white/85">
              {card.subtitle}
            </p>
          </div>
        </div>
        {cards.length > 1 && (
          <div className="flex shrink-0 gap-1">
            <button
              type="button"
              onClick={showPrevious}
              aria-label="Previous setup step"
              className="rounded-full p-2 text-white/90 transition hover:bg-white/15"
            >
              <ArrowLeft size={17} />
            </button>
            <button
              type="button"
              onClick={showNext}
              aria-label="Next setup step"
              className="rounded-full p-2 text-white/90 transition hover:bg-white/15"
            >
              <ArrowRight size={17} />
            </button>
          </div>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-1.5" aria-label="Carousel pages">
          {cards.map((item, index) => (
            <button
              key={item.title}
              type="button"
              aria-label={`Show setup step ${index + 1}`}
              aria-current={index === activeIndex ? "true" : undefined}
              onClick={() => setActiveIndex(index)}
              className={`h-2 rounded-full transition-all ${
                index === displayedIndex ? "w-6 bg-white" : "w-2 bg-white/50"
              }`}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={card.onClick}
          className="inline-flex shrink-0 items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-sm font-semibold text-[#176B3A] transition hover:bg-white/90"
        >
          {card.action}
          <ArrowRight size={16} aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
