'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Search, X } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { useCatalog } from '@/hooks/useCatalog';
import { formatMoney, productImage, productImageAlt } from '@/lib/product-display';
import { useAccessibleDialog } from '@/components/ui/useAccessibleDialog';

type Props = { open: boolean; onClose: () => void };

export default function SearchModal({ open, onClose }: Props) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useAccessibleDialog(open, onClose, inputRef);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const clearId = window.setTimeout(() => setQuery(''), 0);
    const focusId = window.setTimeout(() => inputRef.current?.focus(), 50);
    return () => {
      window.clearTimeout(clearId);
      window.clearTimeout(focusId);
    };
  }, [open]);

  // Loaded when the panel first opens; this is the live (Shopify) catalogue.
  const { products: catalog, loading } = useCatalog(open);
  const uniqueCatalog = useMemo(() => {
    const productsByHandle = new Map<string, (typeof catalog)[number]>();
    for (const product of catalog) productsByHandle.set(product.handle, product);
    return [...productsByHandle.values()];
  }, [catalog]);

  const q = query.trim().toLowerCase();
  const results = q.length < 2 ? [] : uniqueCatalog.filter((p) =>
    p.title.toLowerCase().includes(q) ||
    p.description.toLowerCase().includes(q) ||
    p.category.toLowerCase().includes(q) ||
    p.tags.some((t) => t.includes(q))
  ).slice(0, 8);

  const categoryLinks = [
    { href: '/collections/all', label: 'Shop ALL', description: 'Browse every current style', products: uniqueCatalog.slice(0, 4) },
    { href: '/sale', label: 'SALES', description: 'Current markdowns', products: uniqueCatalog.filter((p) => p.compareAtPrice).slice(0, 4) },
    { href: '/collections/hosiery', label: 'Hosiery', description: 'Sheer and statement hosiery', products: uniqueCatalog.filter((p) => p.category === 'hosiery').slice(0, 4) },
  ];

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduceMotion ? 0 : 0.2 }}
            onClick={onClose} className="fixed inset-0 z-50 bg-black/35" />

          <motion.div
            ref={dialogRef}
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -20 }} transition={{ duration: reduceMotion ? 0 : 0.2 }}
            className="fixed inset-x-0 top-0 z-50 max-h-[92svh] overflow-y-auto bg-wine-950 px-5 pb-10 pt-5 sm:px-8 sm:pb-14"
            role="dialog"
            aria-modal="true"
            aria-labelledby="search-dialog-title"
            tabIndex={-1}
          >
            {/* Input */}
            <div className="mx-auto flex max-w-6xl items-center gap-4 bg-wine-900 px-4 py-3 sm:px-5">
              <Search size={22} className="flex-shrink-0 text-crimson-600" />
              <h2 id="search-dialog-title" className="sr-only">Search</h2>
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="What are you looking for?"
                aria-label="Search products"
                className="flex-1 bg-transparent font-serif text-2xl text-ivory placeholder-ivory-dim focus:outline-none sm:text-4xl"
              />
              <button onClick={onClose} aria-label="Close search" className="flex h-11 w-11 items-center justify-center text-ivory-dim hover:text-gold-400 transition">
                <X size={18} />
              </button>
            </div>

            {/* Results */}
            <div className="mx-auto mt-8 max-w-6xl" aria-live="polite" aria-busy={loading}>
              {q.length >= 2 ? (
                loading ? (
                  <p className="text-sm text-ivory-muted">Searching…</p>
                ) : results.length === 0 ? (
                  <p className="text-sm text-ivory-muted">No results for &quot;{query}&quot;</p>
                ) : (
                  <>
                    <p className="mb-5 text-sm text-ivory-dim">
                      {results.length} result{results.length !== 1 ? 's' : ''}
                    </p>
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                      {results.map((p) => (
                        <Link key={p.id} href={`/products/${p.handle}`} onClick={onClose}
                          className="group grid grid-cols-[5rem_1fr] gap-4 lg:block">
                          <div className="relative aspect-[3/4] w-20 flex-shrink-0 overflow-hidden bg-wine-800 lg:w-full">
                            <Image src={productImage(p)} alt={productImageAlt(p)} fill sizes="120px" className="object-cover" />
                          </div>
                          <div className="min-w-0">
                            <p className="font-serif text-base text-ivory transition group-hover:text-crimson-600 lg:mt-3">{p.title}</p>
                            <p className="mt-1 text-sm text-ivory-muted">{formatMoney(p.price, p.currency)}</p>
                            <p className="mt-1 text-xs text-ivory-dim">{p.variants.some((variant) => variant.stock > 0) ? 'Options in stock' : 'Currently unavailable'}</p>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </>
                )
              ) : (
                <>
                  <div className="mb-6 flex items-end justify-between gap-4">
                    <h3 className="font-serif text-3xl font-medium tracking-[-0.03em]">Browse the edit</h3>
                    <p className="hidden text-sm text-ivory-dim sm:block">Type two letters to search every piece.</p>
                  </div>
                  <div className="grid gap-8 md:grid-cols-3">
                    {categoryLinks.map((category) => (
                      <div key={category.href}>
                        <Link href={category.href} onClick={onClose} className="block transition hover:text-gold-400">
                          <p className="font-serif text-2xl font-medium text-ivory">{category.label}</p>
                          <p className="mt-1 text-sm text-ivory-dim">{category.description}</p>
                        </Link>
                        {category.products.length > 0 && (
                          <div className="mt-4 grid grid-cols-4 gap-2">
                            {category.products.map((p) => (
                              <Link key={p.id} href={`/products/${p.handle}`} onClick={onClose} className="group">
                                <div className="relative aspect-[3/4] overflow-hidden bg-wine-800">
                                  <Image src={productImage(p)} alt={productImageAlt(p)} fill sizes="80px" className="object-cover transition-transform duration-300 group-hover:scale-105" />
                                </div>
                              </Link>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
