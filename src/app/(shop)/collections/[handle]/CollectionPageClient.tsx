'use client';

import { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { X } from 'lucide-react';
import ProductCard from '@/components/product/ProductCard';
import Breadcrumb from '@/components/ui/Breadcrumb';
import QuickViewModal from '@/components/ui/QuickViewModal';
import type { Collection, Product } from '@/types';
import { useScrollRestore } from '@/hooks/useScrollRestore';
import { useAccessibleDialog } from '@/components/ui/useAccessibleDialog';

type SortKey = 'default' | 'price-asc' | 'price-desc' | 'rating' | 'newest';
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
  { value: 'rating', label: 'Top Rated' },
];

export default function CollectionPageClient({ handle, collection, baseProducts }: Props) {
  const { savePosition } = useScrollRestore(`collection-${handle}`);
  const [sort, setSort] = useState<SortKey>('default');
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
      const ai = apparelOrder.indexOf(a); const bi = apparelOrder.indexOf(b);
      if (ai >= 0 || bi >= 0) return (ai < 0 ? 999 : ai) - (bi < 0 ? 999 : bi);
      return a.localeCompare(b, undefined, { numeric: true });
    });
    return {
      sizes,
      colors: [...new Map(variants.map((variant) => [variant.color, variant.colorHex])).entries()].sort(([a], [b]) => a.localeCompare(b)),
    };
  }, [baseProducts]);

  const products = useMemo(() => {
    let list = [...baseProducts];
    list = list.filter((product) => {
      const variants = product.variants.filter((variant) => variant.stock > 0);
      if (inStock && variants.length === 0) return false;
      if ((size || color) && !variants.some((variant) => (!size || variant.size === size) && (!color || variant.color === color))) return false;
      const low = Number(minPrice); const high = Number(maxPrice);
      if (minPrice && product.price < low) return false;
      if (maxPrice && product.price > high) return false;
      return true;
    });

    switch (sort) {
      case 'price-asc': list.sort((a, b) => a.price - b.price); break;
      case 'price-desc': list.sort((a, b) => b.price - a.price); break;
      case 'rating': list.sort((a, b) => b.rating - a.rating); break;
      case 'newest': list = list.filter((p) => p.isNew).concat(list.filter((p) => !p.isNew)); break;
    }

    return list;
  }, [baseProducts, color, inStock, maxPrice, minPrice, size, sort]);
  const activeFilters = [
    inStock ? { label: 'In stock', clear: () => setInStock(false) } : null,
    size ? { label: `Size: ${size}`, clear: () => setSize('') } : null,
    color ? { label: `Color: ${color}`, clear: () => setColor('') } : null,
    minPrice ? { label: `Min: ${minPrice}`, clear: () => setMinPrice('') } : null,
    maxPrice ? { label: `Max: ${maxPrice}`, clear: () => setMaxPrice('') } : null,
  ].filter((filter): filter is { label: string; clear: () => void } => !!filter);
  function clearFilters() { setInStock(false); setSize(''); setColor(''); setMinPrice(''); setMaxPrice(''); }
  const currency = baseProducts[0]?.currency ?? 'USD';
  const currencyLabel = (() => { try { return new Intl.DisplayNames(['en'], { type: 'currency' }).of(currency) ?? currency; } catch { return currency; } })();
  const filterFields = (
    <>
      <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={inStock} onChange={(event) => setInStock(event.target.checked)} /> In stock</label>
      <label className="text-xs">Size<select value={size} onChange={(event) => setSize(event.target.value)} className="mt-1 min-h-11 w-full border border-wine-700 bg-white px-2 text-wine-950"><option value="">All sizes</option>{filterOptions.sizes.map((value) => <option key={value}>{value}</option>)}</select></label>
      <fieldset className="text-xs"><legend>Color</legend><div className="mt-1 flex flex-wrap gap-2">{filterOptions.colors.map(([name, hex]) => <button type="button" key={name} onClick={() => setColor(color === name ? '' : name)} aria-pressed={color === name} className={`flex min-h-11 items-center gap-2 border px-3 ${color === name ? 'border-black bg-black text-white' : 'border-wine-700'}`}><span className="h-4 w-4 rounded-full border border-ivory/40" style={{ backgroundColor: hex }} />{name}</button>)}</div></fieldset>
      <label className="text-xs">Minimum price ({currencyLabel})<input aria-label={`Minimum price in ${currency}`} type="number" min="0" value={minPrice} onChange={(event) => setMinPrice(event.target.value)} className="mt-1 min-h-11 w-full border border-wine-700 bg-white px-2 text-wine-950" /></label>
      <label className="text-xs">Maximum price ({currencyLabel})<input aria-label={`Maximum price in ${currency}`} type="number" min="0" value={maxPrice} onChange={(event) => setMaxPrice(event.target.value)} className="mt-1 min-h-11 w-full border border-wine-700 bg-white px-2 text-wine-950" /></label>
    </>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <Breadcrumb crumbs={[
        { label: 'Home', href: '/' },
        { label: 'Shop All', href: '/collections/all' },
        { label: collection.title },
      ]} />

      <div className="mb-8 flex items-end justify-between gap-5">
        <div>
          <h1 className="font-serif text-3xl font-light text-ivory">{collection.title}</h1>
          {collection.description && <p className="mt-1 text-sm text-ivory-muted">{collection.description}</p>}
          <p className="mt-1 text-xs text-ivory-dim" aria-live="polite">{products.length} products</p>
        </div>
        <div className="flex w-full max-w-md gap-2 sm:w-auto">
          <button type="button" onClick={() => setFiltersOpen(true)} aria-expanded={filtersOpen} aria-haspopup="dialog" className="min-h-12 flex-1 border border-wine-700 px-4 text-xs uppercase tracking-widest lg:hidden">Filter{activeFilters.length ? ` (${activeFilters.length})` : ''}</button>
          <label className="sr-only" htmlFor="collection-sort">Sort products</label>
          <select id="collection-sort" value={sort} onChange={(event) => setSort(event.target.value as SortKey)} className="min-h-12 flex-1 border border-wine-700 bg-wine-900 px-4 text-xs uppercase tracking-widest sm:w-56">
            {SORT_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </div>
      </div>

      <div id="collection-filters" className="mb-5 hidden gap-3 border border-wine-700 bg-wine-900 p-4 lg:grid lg:grid-cols-5">
        {filterFields}
      </div>
      <AnimatePresence>
        {filtersOpen && <>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduceMotion ? 0 : 0.2 }} onClick={() => setFiltersOpen(false)} className="fixed inset-0 z-50 bg-wine-950/80 lg:hidden" />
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
            className="fixed inset-x-0 bottom-0 z-50 flex max-h-[90dvh] flex-col border-t border-gold-600/30 bg-wine-900 lg:hidden"
          >
            <header className="flex items-center justify-between border-b border-wine-700 px-4 py-3"><h2 id="collection-filter-title" className="font-serif text-xl text-ivory">Filter products</h2><button ref={closeFiltersRef} type="button" onClick={() => setFiltersOpen(false)} aria-label="Close filters" className="flex h-11 w-11 items-center justify-center"><X size={18} /></button></header>
            <div className="grid min-h-0 flex-1 gap-5 overflow-y-auto p-4">{filterFields}</div>
            <footer className="flex gap-3 border-t border-wine-700 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]"><button type="button" onClick={() => setFiltersOpen(false)} className="min-h-12 flex-1 bg-gold-400 px-4 text-xs font-medium uppercase tracking-widest text-wine-950">Show {products.length} products</button><button type="button" onClick={clearFilters} className="min-h-12 px-4 text-xs underline">Clear all</button></footer>
          </motion.div>
        </>}
      </AnimatePresence>
      {activeFilters.length > 0 && <div className="mb-6 flex flex-wrap items-center gap-2">{activeFilters.map((filter) => <button type="button" key={filter.label} onClick={filter.clear} aria-label={`Remove ${filter.label} filter`} className="flex min-h-11 items-center border border-wine-700 px-3 text-xs">{filter.label} ×</button>)}{activeFilters.length > 1 && <button type="button" onClick={clearFilters} className="min-h-11 px-3 text-xs underline">Clear all</button>}</div>}

      {products.length === 0 ? (
        <div className="flex h-64 flex-col items-center justify-center border border-gold-600/20 bg-wine-900 text-center">
          <p className="font-serif text-xl font-light italic text-ivory-muted">No styles match these filters</p>
          <p className="mt-2 text-sm text-ivory-dim">Try removing a size, color, or price filter.</p>
          <button type="button" onClick={clearFilters} className="mt-4 min-h-11 border border-gold-400 px-5 text-xs uppercase tracking-widest">Clear all filters</button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4">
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
