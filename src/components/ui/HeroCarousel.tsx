'use client';

import useEmblaCarousel from 'embla-carousel-react';
import Autoplay from 'embla-carousel-autoplay';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { TRY_ON_PRODUCT_PATH } from '@/lib/featured';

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
    tag: 'Fit, considered',
    headline: 'Meet the piece\nbefore it arrives.',
    sub: 'Use the private fit preview to explore a silhouette with more context and less guesswork.',
    cta: 'Explore fit preview',
    href: TRY_ON_PRODUCT_PATH,
  },
  {
    id: 's2',
    image: 'https://images.unsplash.com/photo-1642945680515-faada4c0ca7b?auto=format&fit=crop&w=1600&h=900&q=80',
    tag: 'The hosiery edit',
    headline: 'A quiet change\nof atmosphere.',
    sub: 'Sheer, lace and statement hosiery selected for texture, proportion and how you want to feel.',
    cta: 'Browse hosiery',
    href: '/collections/hosiery',
  },
  {
    id: 's3',
    image: 'https://images.unsplash.com/photo-1526404746352-668ded9b50ab?auto=format&fit=crop&w=1600&h=900&q=80',
    tag: 'Private sale',
    headline: 'The considered\nlast chance.',
    sub: 'A smaller edit of current markdowns, with fit notes and availability kept clear.',
    cta: 'Browse the sale',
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
    <section aria-label="Featured collections" className="relative min-h-[720px] overflow-hidden bg-wine-900 lg:h-[calc(100svh-4.5rem)] lg:min-h-[660px]">
      <div ref={emblaRef} className="h-full overflow-hidden">
        <div className="flex h-full">
          {SLIDES.map((slide, index) => (
            <div key={slide.id} className="grid w-full min-w-full max-w-full flex-shrink-0 grid-rows-[52svh_auto] lg:h-full lg:grid-cols-[44%_56%] lg:grid-rows-1">
              <div className="order-2 flex min-h-[360px] min-w-0 flex-col justify-between px-6 pb-9 pt-10 sm:px-10 lg:order-1 lg:min-h-0 lg:px-14 lg:pb-12 lg:pt-14 xl:px-20 xl:pt-20">
                <div className="flex items-center justify-between text-sm text-ivory-dim">
                  <span>{slide.tag}</span>
                  <span aria-label={`Slide ${index + 1} of ${SLIDES.length}`}>0{index + 1} / 0{SLIDES.length}</span>
                </div>
                <div className="my-10 max-w-xl lg:my-auto">
                  {index === 0 ? <h1 className="max-w-full whitespace-pre-line break-words font-serif text-[clamp(2.75rem,6.2vw,6.6rem)] font-medium leading-[0.97] tracking-[-0.055em] text-ivory">
                    {slide.headline}
                  </h1> : <h2 className="max-w-full whitespace-pre-line break-words font-serif text-[clamp(2.75rem,6.2vw,6.6rem)] font-medium leading-[0.97] tracking-[-0.055em] text-ivory">
                    {slide.headline}
                  </h2>}
                  <p className="mt-7 max-w-md text-[15px] leading-7 text-ivory-muted sm:text-base">
                    {slide.sub}
                  </p>
                  <Link
                    href={slide.href}
                    className="mt-8 inline-flex min-h-12 items-center gap-3 bg-crimson-600 px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-crimson-700"
                  >
                    {slide.cta}<ArrowRight size={16} aria-hidden="true" />
                  </Link>
                </div>
                <p className="max-w-sm text-xs leading-5 text-ivory-dim">Discreet packaging · Clear fit notes · Considered returns</p>
              </div>
              <div className="relative order-1 overflow-hidden bg-wine-800 lg:order-2">
                <Image
                  src={slide.image}
                  alt=""
                  fill
                  priority={index === 0}
                  sizes="(max-width: 1024px) 100vw, 56vw"
                  className="object-cover object-center transition-opacity duration-700"
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Prev / Next */}
      <button
        onClick={prev}
        aria-label="Previous featured story"
        className="absolute left-4 top-[26svh] flex h-11 w-11 -translate-y-1/2 items-center justify-center bg-wine-950 text-ivory transition-colors hover:bg-crimson-600 hover:text-white lg:left-auto lg:right-[calc(56%+4.5rem)] lg:top-auto lg:bottom-11 lg:translate-y-0"
      >
        <ChevronLeft size={18} />
      </button>
      <button
        onClick={next}
        aria-label="Next featured story"
        className="absolute right-4 top-[26svh] flex h-11 w-11 -translate-y-1/2 items-center justify-center bg-wine-950 text-ivory transition-colors hover:bg-crimson-600 hover:text-white lg:right-[calc(56%+1.5rem)] lg:top-auto lg:bottom-11 lg:translate-y-0"
      >
        <ChevronRight size={18} />
      </button>

      <div className="absolute right-6 top-[calc(52svh-1.75rem)] flex gap-2 lg:right-8 lg:top-8">
        {SLIDES.map((_, i) => (
          <button
            key={i}
            onClick={() => emblaApi?.scrollTo(i)}
            aria-label={`Show featured story ${i + 1}`}
            className={`h-1 transition-[width,background-color] ${i === activeIndex ? 'w-8 bg-white' : 'w-4 bg-white/45'}`}
          />
        ))}
      </div>
    </section>
  );
}
