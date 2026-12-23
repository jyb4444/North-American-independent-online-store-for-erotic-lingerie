'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useState } from 'react';
import { motion } from 'framer-motion';
import type { Product } from '@/types';
import { track } from '@/lib/analytics';
import FitConfidenceBadge from '@/components/product/FitConfidenceBadge';
import WishlistButton from '@/components/product/WishlistButton';
import { formatMoney, productImage, productImageAlt } from '@/lib/product-display';

type Props = { product: Product };

export default function ProductCard({ product, onQuickView }: Props & { onQuickView?: (p: Product) => void }) {
  const [hovered, setHovered] = useState(false);
  const inStockVariants = product.variants.filter((variant) => variant.stock > 0);
  const uniqueColors = [...new Map(inStockVariants.map((v) => [v.color, v])).values()];
  const uniqueSizes = [...new Set(inStockVariants.map((v) => v.size))];
  const discountPct = product.compareAtPrice
    ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100)
    : null;

  function hasSizeStock(size: string) {
    return product.variants.some((v) => v.size === size && v.stock > 0);
  }

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="group block"
    >
      {/* Image */}
      <div className="relative aspect-[3/4] overflow-hidden bg-wine-800">
        <Link href={`/products/${product.handle}`} onClick={() => track.productViewed(product)} className="relative block h-full">
          <Image
            src={hovered && product.images[1] ? product.images[1] : productImage(product)}
            alt={hovered && product.images[1] ? productImageAlt(product, 1) : productImageAlt(product)}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.025]"
          />

        </Link>

        {/* Badges */}
        <div className="absolute left-3 top-3 flex flex-col gap-1.5">
          {product.isNew && (
            <span className="bg-wine-950 px-2.5 py-1 text-xs font-medium text-ivory">
              New arrival
            </span>
          )}
        </div>
        <div className="absolute right-3 top-3 z-10">
          <WishlistButton product={product} variant="icon" source="product_card" />
        </div>

        {/* Size availability chips — appear on hover */}
        <div className={`absolute bottom-0 left-0 right-0 flex items-center justify-between gap-2 bg-ivory px-3 py-3 text-wine-950 transition-[transform,opacity] duration-300 ${hovered ? 'translate-y-0 opacity-100' : 'translate-y-full opacity-0 focus-within:translate-y-0 focus-within:opacity-100'}`}>
          <div className="flex flex-wrap gap-1">
            {uniqueSizes.map((size) => {
              const inStock = hasSizeStock(size);
              return (
                <span
                  key={size}
                  className={`px-1.5 py-0.5 text-xs font-medium ${
                    inStock
                      ? 'text-wine-950'
                      : 'text-wine-600 line-through'
                  }`}
                >
                  {size}
                </span>
              );
            })}
          </div>
          {onQuickView && (
            <button
              onClick={(e) => { e.preventDefault(); onQuickView(product); }}
              className="flex-shrink-0 text-xs font-semibold underline underline-offset-4 transition-opacity hover:opacity-60"
            >
              Quick View
            </button>
          )}
        </div>
      </div>

      {/* Info */}
      <div className="mt-4 space-y-2">
        <Link
          href={`/products/${product.handle}`}
          onClick={() => track.productViewed(product)}
          className="block font-serif text-[17px] font-medium leading-snug tracking-[-0.015em] text-ivory transition hover:text-crimson-600"
        >
          {product.title}
        </Link>

        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <span className={product.compareAtPrice ? 'text-sm font-semibold text-crimson-600' : 'text-sm font-medium text-ivory-muted'}>
            {formatMoney(product.price, product.currency)}
          </span>
          {product.compareAtPrice && (
            <>
              <span className="text-sm text-ivory-dim line-through">
                {formatMoney(product.compareAtPrice, product.currency)}
              </span>
              {discountPct && (
                <span className="text-xs text-crimson-600">
                  Save {discountPct}%
                </span>
              )}
            </>
          )}
        </div>

        <p className="text-xs leading-5 text-ivory-dim" aria-label={`Available colors: ${uniqueColors.map((variant) => variant.color).join(', ') || 'none'}`}>
          {uniqueSizes.length === 1 && uniqueSizes[0] === 'Free Size' ? 'One size' : `Sizes ${uniqueSizes.join(', ') || 'unavailable'}`} · {uniqueColors.length} {uniqueColors.length === 1 ? 'color' : 'colors'}
        </p>

        <FitConfidenceBadge product={product} variant="card" />

        {/* Color swatches */}
        <div className="flex gap-1.5 pt-0.5">
          {uniqueColors.map((v) => (
            <motion.span
              key={v.color}
              whileHover={{ scale: 1.25 }}
              className="h-3 w-3 rounded-full border border-wine-600"
              style={{ backgroundColor: v.colorHex }}
              title={v.color}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
