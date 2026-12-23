'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowDownUp, Check, ChevronDown, SlidersHorizontal, X } from 'lucide-react';
import ProductCard from '@/components/product/ProductCard';
import Breadcrumb from '@/components/ui/Breadcrumb';
import QuickViewModal from '@/components/ui/QuickViewModal';
import type { Collection, Product } from '@/types';
import { useScrollRestore } from '@/hooks/useScrollRestore';
import { useAccessibleDialog } from '@/components/ui/useAccessibleDialog';

type SortKey = 'default' | 'price-asc' | 'price-desc' | 'newest';

type Props = {
  handle: string;
  collection: Collection;
  baseProducts: Product[];
};

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'default', label: 'Featured' },
  { value: 'newest', label: 'Newest' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
];

export default function CollectionPageClient({ handle, collection, baseProducts }: Props) {
  const { savePosition } = useScrollRestore(`collection-${handle}`);
  const [sort, setSort] = useState<SortKey>('default');
  const [sortOpen, setSortOpen] = useState(false);
  const sortMenuRef = useRef<HTMLDivElement>(null);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [inStock, setInStock] = useState(false);
  const [size, setSize] = useState('');
  const [color, setColor] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const closeFiltersRef = useRef<HTMLButtonElement>(null);
  const filtersDialogRef = useAccessibleDialog(filtersOpen, () => setFiltersOpen(false), closeFiltersRef);
  const reduceMotion = useReducedMotion();

  const filterOptions = useMemo(() => {
    const variants = baseProducts.flatMap((product) => product.variants).filter((variant) => variant.stock > 0);
    const apparelOrder = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Free Size'];
    const sizes = [...new Set(variants.map((variant) => variant.size))].sort((a, b) => {
      const ai = apparelOrder.indexOf(a);
      const bi = apparelOrder.indexOf(b);
      if (ai >= 0 || bi >= 0) return (ai < 0 ? 999 : ai) - (bi < 0 ? 999 : bi);
      return a.localeCompare(b, undefined, { numeric: true });
    });
    return {
      sizes,
      colors: [...new Map(variants.map((variant) => [variant.color, variant.colorHex])).entries()]
        .sort(([a], [b]) => a.localeCompare(b)),
    };
  }, [baseProducts]);

  useEffect(() => {
    function closeOnOutsideClick(event: MouseEvent) {
      if (sortMenuRef.current && !sortMenuRef.current.contains(event.target as Node)) setSortOpen(false);
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setSortOpen(false);
    }

    document.addEventListener('mousedown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('mousedown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, []);

  const products = useMemo(() => {
    let list = [...baseProducts];
    list = list.filter((product) => {
      const availableVariants = product.variants.filter((variant) => variant.stock > 0);
      if (inStock && availableVariants.length === 0) return false;
      if ((size || color) && !availableVariants.some((variant) =>
        (!size || variant.size === size) && (!color || variant.color === color)
      )) return false;
      const low = Number(minPrice);
      const high = Number(maxPrice);
      if (minPrice && Number.isFinite(low) && product.price < low) return false;
      if (maxPrice && Number.isFinite(high) && product.price > high) return false;
      return true;
    });

    switch (sort) {
      case 'price-asc': list.sort((a, b) => a.price - b.price); break;
      case 'price-desc': list.sort((a, b) => b.price - a.price); break;
      case 'newest': list = list.filter((product) => product.isNew).concat(list.filter((product) => !product.isNew)); break;
    }

    return list;
  }, [baseProducts, color, inStock, maxPrice, minPrice, size, sort]);

  const selectedSortLabel = SORT_OPTIONS.find((option) => option.value === sort)?.label ?? 'Featured';
  const activeFilters = [
    inStock ? { label: 'In stock', clear: () => setInStock(false) } : null,
    size ? { label: `Size: ${size}`, clear: () => setSize('') } : null,
    color ? { label: `Color: ${color}`, clear: () => setColor('') } : null,
    minPrice ? { label: `Min: ${minPrice}`, clear: () => setMinPrice('') } : null,
    maxPrice ? { label: `Max: ${maxPrice}`, clear: () => setMaxPrice('') } : null,
  ].filter((filter): filter is { label: string; clear: () => void } => Boolean(filter));
  const currency = baseProducts[0]?.currency ?? 'USD';
  const currencyLabel = (() => {
    try {
      return new Intl.DisplayNames(['en'], { type: 'currency' }).of(currency) ?? currency;
    } catch {
      return currency;
    }
  })();

  function clearFilters() {
    setInStock(false);
    setSize('');
    setColor('');
    setMinPrice('');
    setMaxPrice('');
  }

  const filterFields = (
    <>
      <label className="flex min-h-11 items-center gap-3 self-start text-sm text-ivory lg:mt-6">
        <input
          type="checkbox"
          checked={inStock}
          onChange={(event) => setInStock(event.target.checked)}
          className="h-4 w-4 accent-crimson-600"
        />
        In stock
      </label>
      <label className="text-xs font-medium text-ivory-muted">
        Size
        <select
          value={size}
          onChange={(event) => setSize(event.target.value)}
          className="mt-2 min-h-11 w-full border border-wine-700 bg-wine-950 px-3 text-sm text-ivory"
        >
          <option value="">All sizes</option>
          {filterOptions.sizes.map((value) => <option key={value}>{value}</option>)}
        </select>
      </label>
      <fieldset className="text-xs font-medium text-ivory-muted">
        <legend>Color</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {filterOptions.colors.map(([name, hex]) => (
            <button
              type="button"
              key={name}
              onClick={() => setColor(color === name ? '' : name)}
              aria-pressed={color === name}
              className={`flex min-h-11 items-center gap-2 border px-3 text-sm transition-colors ${
                color === name
                  ? 'border-crimson-600 bg-crimson-600 text-white'
                  : 'border-wine-700 bg-wine-950 text-ivory hover:border-crimson-600'
              }`}
            >
              <span aria-hidden="true" className="h-4 w-4 rounded-full border border-wine-600" style={{ backgroundColor: hex }} />
              {name}
            </button>
          ))}
        </div>
      </fieldset>
      <label className="text-xs font-medium text-ivory-muted">
        Minimum price ({currencyLabel})
        <input
          aria-label={`Minimum price in ${currency}`}
          type="number"
          inputMode="decimal"
          min="0"
          value={minPrice}
          onChange={(event) => setMinPrice(event.target.value)}
          className="mt-2 min-h-11 w-full border border-wine-700 bg-wine-950 px-3 text-sm text-ivory"
        />
      </label>
      <label className="text-xs font-medium text-ivory-muted">
        Maximum price ({currencyLabel})
        <input
          aria-label={`Maximum price in ${currency}`}
          type="number"
          inputMode="decimal"
          min="0"
          value={maxPrice}
          onChange={(event) => setMaxPrice(event.target.value)}
          className="mt-2 min-h-11 w-full border border-wine-700 bg-wine-950 px-3 text-sm text-ivory"
        />
      </label>
    </>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:py-16">
      <Breadcrumb crumbs={[
        { label: 'Home', href: '/' },
        { label: 'Shop All', href: '/collections/all' },
        ...(handle === 'all' ? [] : [{ label: collection.title }]),
      ]} />

      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
        <div className="max-w-2xl">
          <h1 className="font-serif text-5xl font-medium leading-none tracking-[-0.04em] text-ivory sm:text-6xl">
            {collection.title}
          </h1>
          {collection.description && (
            <p className="mt-4 max-w-lg text-base leading-7 text-ivory-muted">
              {collection.description}
            </p>
          )}
        </div>

        <div className="flex w-full gap-2 sm:w-auto">
          <button
            type="button"
            onClick={() => setFiltersOpen(true)}
            aria-expanded={filtersOpen}
            aria-haspopup="dialog"
            className="flex min-h-12 flex-1 items-center justify-center gap-2 border border-wine-700 bg-wine-950 px-4 text-sm font-medium text-ivory transition-colors hover:border-crimson-600 lg:hidden"
          >
            <SlidersHorizontal aria-hidden="true" className="h-4 w-4 text-crimson-600" />
            Filter{activeFilters.length ? ` (${activeFilters.length})` : ''}
          </button>

          <div ref={sortMenuRef} className="relative min-w-0 flex-1 sm:w-64 sm:flex-none">
          <button
            type="button"
            onClick={() => setSortOpen((open) => !open)}
            aria-label={`Sort products: ${selectedSortLabel}`}
            aria-haspopup="listbox"
            aria-expanded={sortOpen}
            aria-controls="collection-sort-options"
            className="flex min-h-12 w-full items-center justify-between gap-4 bg-wine-900 px-4 text-left text-sm font-medium text-ivory transition-colors hover:bg-wine-800"
          >
            <span className="flex min-w-0 items-center gap-3">
              <ArrowDownUp aria-hidden="true" className="h-4 w-4 shrink-0 text-crimson-600" strokeWidth={1.75} />
              <span className="truncate">{selectedSortLabel}</span>
            </span>
            <ChevronDown
              aria-hidden="true"
              className={`h-4 w-4 shrink-0 transition-transform duration-200 ${sortOpen ? 'rotate-180' : ''}`}
              strokeWidth={1.75}
            />
          </button>

          {sortOpen && (
            <div
              id="collection-sort-options"
              role="listbox"
              aria-label="Sort products"
              className="absolute right-0 top-[calc(100%+0.5rem)] z-30 w-full bg-ivory p-2 text-wine-950"
            >
              {SORT_OPTIONS.map((option) => {
                const selected = option.value === sort;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => {
                      setSort(option.value);
                      setSortOpen(false);
                    }}
                    className={`flex min-h-11 w-full items-center justify-between px-3 text-left text-sm transition-colors ${selected ? 'bg-wine-900 font-semibold text-ivory' : 'text-wine-950 hover:bg-wine-900 hover:text-ivory'}`}
                  >
                    <span>{option.label}</span>
                    {selected && <Check aria-hidden="true" className="h-4 w-4 text-crimson-600" />}
                  </button>
                );
              })}
            </div>
          )}
          </div>
        </div>
      </div>

      <div className="mb-10 mt-12 flex items-center justify-between bg-wine-900 px-4 py-4 sm:px-5">
        <p aria-live="polite" className="text-sm text-ivory-muted">
          <span className="font-semibold text-ivory">{products.length}</span>{' '}
          {products.length === 1 ? 'piece' : 'pieces'}
        </p>
        <p className="hidden text-sm text-ivory-dim sm:block">Curated for the current edit</p>
      </div>

      <div
        id="collection-filters"
        className="mb-6 hidden gap-5 border border-wine-700 bg-wine-900 p-5 lg:grid lg:grid-cols-[0.6fr_1fr_1.5fr_1fr_1fr]"
      >
        {filterFields}
      </div>

      <AnimatePresence>
        {filtersOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.2 }}
              onClick={() => setFiltersOpen(false)}
              className="fixed inset-0 z-50 bg-ivory/55 lg:hidden"
            />
            <motion.div
              ref={filtersDialogRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="collection-filter-title"
              tabIndex={-1}
              initial={reduceMotion ? { opacity: 0 } : { y: '100%' }}
              animate={reduceMotion ? { opacity: 1 } : { y: 0 }}
              exit={reduceMotion ? { opacity: 0 } : { y: '100%' }}
              transition={{ duration: reduceMotion ? 0 : 0.2 }}
              className="fixed inset-x-0 bottom-0 z-50 flex max-h-[90svh] flex-col border-t border-wine-700 bg-wine-950 overscroll-contain lg:hidden"
            >
              <header className="flex items-center justify-between border-b border-wine-700 px-5 py-3">
                <h2 id="collection-filter-title" className="font-serif text-2xl font-medium text-ivory">Filter products</h2>
                <button
                  ref={closeFiltersRef}
                  type="button"
                  onClick={() => setFiltersOpen(false)}
                  aria-label="Close filters"
                  className="flex h-11 w-11 items-center justify-center text-ivory-muted transition-colors hover:text-crimson-600"
                >
                  <X aria-hidden="true" size={18} />
                </button>
              </header>
              <div className="grid min-h-0 flex-1 gap-6 overflow-y-auto p-5">{filterFields}</div>
              <footer className="flex gap-3 border-t border-wine-700 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
                <button
                  type="button"
                  onClick={() => setFiltersOpen(false)}
                  className="min-h-12 flex-1 bg-crimson-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-crimson-700"
                >
                  Show {products.length} {products.length === 1 ? 'piece' : 'pieces'}
                </button>
                <button type="button" onClick={clearFilters} className="min-h-12 px-4 text-sm text-ivory underline underline-offset-4">
                  Clear all
                </button>
              </footer>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {activeFilters.length > 0 && (
        <div className="mb-8 flex flex-wrap items-center gap-2">
          {activeFilters.map((filter) => (
            <button
              type="button"
              key={filter.label}
              onClick={filter.clear}
              aria-label={`Remove ${filter.label} filter`}
              className="flex min-h-11 items-center gap-2 border border-wine-700 bg-wine-900 px-3 text-xs text-ivory transition-colors hover:border-crimson-600"
            >
              {filter.label}
              <X aria-hidden="true" size={13} />
            </button>
          ))}
          {activeFilters.length > 1 && (
            <button type="button" onClick={clearFilters} className="min-h-11 px-3 text-xs text-ivory-muted underline underline-offset-4">
              Clear all
            </button>
          )}
        </div>
      )}

      {products.length === 0 ? (
        <div className="flex h-64 flex-col items-center justify-center bg-wine-900 text-center">
          <p className="font-serif text-2xl font-medium text-ivory">No pieces match these filters.</p>
          <p className="mt-2 text-sm text-ivory-muted">Try removing a size, color or price filter.</p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-5 min-h-11 border border-crimson-600 px-5 text-sm font-medium text-crimson-600 transition-colors hover:bg-crimson-600 hover:text-white"
          >
            Clear all filters
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-5 sm:gap-y-12 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-6 lg:gap-y-14">
            {products.map((product) => (
              <div key={product.id} onClick={savePosition}>
                <ProductCard product={product} onQuickView={setQuickViewProduct} />
              </div>
            ))}
          </div>
          <QuickViewModal product={quickViewProduct} onClose={() => setQuickViewProduct(null)} />
        </>
      )}
    </div>
  );
}
