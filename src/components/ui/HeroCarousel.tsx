'use client';

import useEmblaCarousel from 'embla-carousel-react';
import Autoplay from 'embla-carousel-autoplay';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ChevronLeft, ChevronRight } from 'lucide-react';

type Slide = {
  id: string;
  image: string;
  tag: string;
  headline: string;
  sub: string;
  cta: string;
  href: string;
};

const SLIDES: Slide[] = [
  {
    id: 's1',
    image: 'https://images.unsplash.com/photo-1574539602047-548bf9557352?auto=format&fit=crop&w=1600&h=900&q=80',
    tag: 'New Arrivals',
    headline: 'Explore The\nLatest Edit',
    sub: 'Discover the newest styles selected for the Self Love collection.',
    cta: 'Shop New Arrivals',
    href: '/collections/all?sort=newest',
  },
  {
    id: 's2',
    image: 'https://images.unsplash.com/photo-1642945680515-faada4c0ca7b?auto=format&fit=crop&w=1600&h=900&q=80',
    tag: 'Sheer Hosiery Edit',
    headline: 'Hosiery Edit\nFor Every Look',
    sub: 'Explore sheer, lace, and statement hosiery selected for the current private edit.',
    cta: 'Shop Hosiery',
    href: '/collections/hosiery',
  },
  {
    id: 's3',
    image: 'https://images.unsplash.com/photo-1526404746352-668ded9b50ab?auto=format&fit=crop&w=1600&h=900&q=80',
    tag: 'Current Markdowns',
    headline: 'Private Sale\nSelections',
    sub: 'Browse styles with active sale pricing while they are still available.',
    cta: 'Shop SALES',
    href: '/sale',
  },
];

export default function HeroCarousel() {
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true }, [
    Autoplay({ delay: 5000, stopOnInteraction: true }),
  ]);
  const [activeIndex, setActiveIndex] = useState(0);

  const prev = useCallback(() => emblaApi?.scrollPrev(), [emblaApi]);
  const next = useCallback(() => emblaApi?.scrollNext(), [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    emblaApi.on('select', () => setActiveIndex(emblaApi.selectedScrollSnap()));
  }, [emblaApi]);

  return (
    <div className="relative h-[88vh] min-h-[560px] overflow-hidden">
      <div ref={emblaRef} className="h-full overflow-hidden">
        <div className="flex h-full">
          {SLIDES.map((slide, index) => (
            <div key={slide.id} className="relative h-full min-w-full flex-shrink-0">
              <Image
                src={slide.image}
                alt={slide.headline}
                fill
                priority={index === 0}
                sizes="100vw"
                className="object-cover object-center"
              />
              {/* Gradient overlay */}
              <div className="absolute inset-0 bg-gradient-to-t from-wine-950 via-wine-950/50 to-wine-950/10" />
              <div className="absolute inset-0 bg-gradient-to-r from-wine-950/60 via-transparent to-transparent" />

              {/* Content */}
              <div className="absolute bottom-0 left-0 right-0 mx-auto max-w-7xl px-6 pb-20 sm:px-8">
                <p className="mb-4 text-xs font-medium uppercase tracking-[0.4em] text-gold-400">
                  {slide.tag}
                </p>
                {index === 0 ? <h1 className="font-serif max-w-xl whitespace-pre-line text-6xl font-light leading-tight tracking-tight text-ivory md:text-7xl">
                  {slide.headline.split('\n')[0]}
                  <br />
                  <span className="italic text-gold-400">{slide.headline.split('\n')[1]}</span>
                </h1> : <h2 className="font-serif max-w-xl whitespace-pre-line text-6xl font-light leading-tight tracking-tight text-ivory md:text-7xl">
                  {slide.headline.split('\n')[0]}
                  <br />
                  <span className="italic text-gold-400">{slide.headline.split('\n')[1]}</span>
                </h2>}
                <p className="mt-5 max-w-xs text-sm font-light leading-relaxed text-ivory-muted">
                  {slide.sub}
                </p>
                <Link
                  href={slide.href}
                  className="mt-10 inline-block border border-gold-400 px-8 py-3.5 text-xs font-medium uppercase tracking-[0.2em] text-gold-400 transition hover:bg-gold-400 hover:text-wine-950"
                >
                  {slide.cta}
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Prev / Next: kept below the copy so they never cover the headline */}
      <div className="absolute bottom-5 right-5 flex gap-2 sm:right-8">
      <button
        type="button"
        onClick={prev}
        aria-label="Previous slide"
        className="border border-gold-600/30 p-2.5 text-gold-400/70 backdrop-blur-sm transition hover:border-gold-400 hover:text-gold-400"
      >
        <ChevronLeft size={18} />
      </button>
      <button
        type="button"
        onClick={next}
        aria-label="Next slide"
        className="border border-gold-600/30 p-2.5 text-gold-400/70 backdrop-blur-sm transition hover:border-gold-400 hover:text-gold-400"
      >
        <ChevronRight size={18} />
      </button>
      </div>

      {/* Dots */}
      <div className="absolute bottom-7 left-1/2 flex -translate-x-1/2 gap-2">
        {SLIDES.map((_, i) => (
          <button
            key={i}
            type="button"
            onClick={() => emblaApi?.scrollTo(i)}
            aria-label={`Go to slide ${i + 1}`}
            aria-current={i === activeIndex}
            className="flex h-6 items-center"
          >
            <span className={`h-px transition-all ${i === activeIndex ? 'w-8 bg-gold-400' : 'w-4 bg-gold-600/40'}`} />
          </button>
        ))}
      </div>
    </div>
  );
}
