import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import HeroCarousel from '@/components/ui/HeroCarousel';
import ProductCarousel from '@/components/ui/ProductCarousel';
import ProductCard from '@/components/product/ProductCard';
import RecentlyViewedSection from '@/components/ui/RecentlyViewedSection';
import { getAllProducts, getBestsellers, getNewArrivals } from '@/lib/products';
import JsonLd from '@/components/seo/JsonLd';
import { absoluteUrl, publicPageMetadata } from '@/lib/seo';
import SuccessNotice from '@/components/ui/SuccessNotice';

export const metadata = publicPageMetadata({
  title: 'Self Love — Intimate Apparel, Lingerie & Hosiery',
  description: 'Shop curated intimate apparel, lingerie and hosiery with discreet shopping and thoughtful size guidance.',
  path: '/',
});

export const dynamic = 'force-dynamic';

export default async function HomePage({ searchParams }: { searchParams: Promise<{ newsletter?: string }> }) {
  const newsletterStatus = (await searchParams).newsletter;
  const [newArrivals, bestsellers, allProducts] = await Promise.all([
    getNewArrivals(),
    getBestsellers(),
    getAllProducts(),
  ]);
  const hotProducts = [...bestsellers, ...allProducts]
    .filter((product, index, products) => products.findIndex((p) => p.id === product.id) === index)
    .sort((a, b) => Number(b.isBestseller) - Number(a.isBestseller) || b.rating - a.rating)
    .slice(0, 8);
  const featuredProducts = [...newArrivals, ...hotProducts]
    .filter((product, index, products) => products.findIndex((item) => item.id === product.id) === index);

  return (
    <>
      {featuredProducts.length > 0 && <JsonLd data={{
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: 'Featured Self Love styles',
        numberOfItems: featuredProducts.length,
        itemListElement: featuredProducts.map((product, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: product.title,
          url: absoluteUrl(`/products/${product.handle}`),
          ...(product.images[0] ? { image: product.images[0] } : {}),
        })),
      }} />}
      <div className="pb-28">
        {newsletterStatus && (
          <div className="mx-auto w-full max-w-7xl px-4 pt-5 sm:px-6">
            {newsletterStatus === 'confirmed' && <SuccessNotice title="Email confirmed">Your existing email subscription is confirmed.</SuccessNotice>}
            {newsletterStatus === 'unsubscribed' && <SuccessNotice title="Unsubscribed">You will no longer receive marketing email.</SuccessNotice>}
            {newsletterStatus === 'invalid' && <p role="alert" className="border border-crimson-400/30 bg-crimson-700/10 px-4 py-3 text-sm text-crimson-400">This email link is invalid or has already been used.</p>}
          </div>
        )}
        <HeroCarousel />

        <section className="bg-crimson-600 px-6 py-20 text-white sm:px-10 lg:py-28">
          <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[1.15fr_0.85fr] lg:items-end">
            <h2 className="max-w-4xl font-serif text-[clamp(2.75rem,5.4vw,5.8rem)] font-medium leading-[1.02] tracking-[-0.045em]">
              Shop for the way you want to feel—without explaining it to anyone.
            </h2>
            <div className="max-w-lg lg:justify-self-end">
              <p className="text-base leading-7 text-white/82">
                Self Love brings fit guidance, discreet fulfillment and a considered edit into one calm place. Browse privately, compare clearly, and choose at your own pace.
              </p>
              <Link href="/collections/all" className="mt-7 inline-flex min-h-11 items-center gap-3 text-sm font-semibold underline decoration-2 underline-offset-8">
                Enter the full edit <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:py-28">
          <div className="mb-12 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <p className="mb-3 text-sm text-crimson-600">The latest arrivals</p>
              <h2 className="font-serif text-4xl font-medium tracking-[-0.035em] text-ivory sm:text-6xl">New to the private edit.</h2>
            </div>
            <Link href="/collections/all" className="inline-flex items-center gap-2 text-sm font-medium text-ivory underline decoration-wine-600 underline-offset-8 transition-colors hover:text-crimson-600">
              View every piece <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
          <ProductCarousel products={newArrivals} />
        </section>

        <section className="bg-wine-900 px-6 py-16 sm:px-10 lg:py-20">
          <div className="mx-auto grid max-w-7xl gap-10 md:grid-cols-3 md:gap-12">
            {[
              ['Fit without pressure', 'Straightforward size notes and a clear size guide help you assess a piece before committing.'],
              ['Privacy by default', 'Your order arrives in discreet packaging, with clear tracking and no revealing exterior details.'],
              ['Aftercare that is clear', 'Delivery and return conditions stay visible, so the practical details never become an afterthought.'],
            ].map(([title, copy]) => (
              <article key={title}>
                <h3 className="font-serif text-2xl font-medium tracking-[-0.025em]">{title}</h3>
                <p className="mt-3 text-sm leading-6 text-ivory-muted">{copy}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:py-28">
          <div className="mb-12 grid gap-5 md:grid-cols-[1fr_auto] md:items-end">
            <div>
              <p className="mb-3 text-sm text-crimson-600">Most returned to</p>
              <h2 className="font-serif text-4xl font-medium tracking-[-0.035em] text-ivory sm:text-6xl">The pieces people choose again.</h2>
            </div>
            <p className="max-w-xs text-sm leading-6 text-ivory-muted">A live view of the edit’s most considered silhouettes, ranked by current interest and reviews.</p>
          </div>
          <div className="grid grid-cols-2 gap-5 md:grid-cols-4">
            {hotProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
        <section className="mx-auto max-w-7xl px-4 pt-4 sm:px-6">
          <RecentlyViewedSection />
        </section>
      </div>
    </>
  );
}
