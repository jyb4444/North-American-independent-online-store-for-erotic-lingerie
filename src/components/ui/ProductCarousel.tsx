'use client';

import useEmblaCarousel from 'embla-carousel-react';
import { useCallback } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import ProductCard from '@/components/product/ProductCard';
import type { Product } from '@/types';

type Props = { products: Product[] };

export default function ProductCarousel({ products }: Props) {
  const [emblaRef, emblaApi] = useEmblaCarousel({
    align: 'start',
    containScroll: 'trimSnaps',
    dragFree: true,
  });

  const prev = useCallback(() => emblaApi?.scrollPrev(), [emblaApi]);
  const next = useCallback(() => emblaApi?.scrollNext(), [emblaApi]);

  return (
    <div className="relative">
      {/* Nav buttons */}
      <button
        onClick={prev}
        aria-label="Previous products"
        className="absolute -left-5 top-[34%] z-10 hidden h-11 w-11 items-center justify-center bg-ivory text-wine-950 transition-colors hover:bg-crimson-600 hover:text-white md:flex"
      >
        <ChevronLeft size={16} />
      </button>
      <button
        onClick={next}
        aria-label="Next products"
        className="absolute -right-5 top-[34%] z-10 hidden h-11 w-11 items-center justify-center bg-ivory text-wine-950 transition-colors hover:bg-crimson-600 hover:text-white md:flex"
      >
        <ChevronRight size={16} />
      </button>

      {/* Carousel */}
      <div ref={emblaRef} className="overflow-hidden">
        <div className="flex gap-4">
          {products.map((product) => (
            <div
              key={product.id}
              className="min-w-[calc(50%-8px)] flex-shrink-0 sm:min-w-[calc(33.333%-11px)] lg:min-w-[calc(25%-12px)]"
            >
              <ProductCard product={product} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
