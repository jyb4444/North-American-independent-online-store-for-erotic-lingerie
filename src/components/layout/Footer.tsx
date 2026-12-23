import Link from 'next/link';
import Image from 'next/image';
import { referralRewardsEnabled } from '@/lib/referral-config';

export default function Footer() {
  const referralsEnabled = referralRewardsEnabled();
  const accountLinks = [
    ['My Account', '/account'], ['Order History', '/account/orders'],
    ['Return Items', '/returns'], ['Track Package', '/track'], ['Gift Cards', '/pages/gift-card'],
    ...(referralsEnabled ? [['Referral Program', '/pages/referral']] : []),
  ];
  return (
    <footer className="bg-ivory py-16 text-wine-950 lg:py-20">
      <div className="mx-auto max-w-7xl px-6 sm:px-8">

        {/* Brand + divider */}
        <div className="mb-14 grid gap-8 lg:grid-cols-[1.25fr_0.75fr] lg:items-end">
          <div>
          <Image
            src="/logo.png"
            alt="Self Love"
            width={72}
            height={72}
            className="h-16 w-16 rounded-full object-cover"
          />
          <p className="mt-5 font-serif text-[clamp(3.8rem,9vw,8rem)] font-medium leading-none tracking-[-0.065em] text-wine-950">Self Love</p>
          </div>
          <p className="max-w-md text-base leading-7 text-wine-600 lg:justify-self-end">An intimate-apparel edit for private discovery, clear fit decisions and choosing entirely for yourself.</p>
        </div>

        <div className="grid grid-cols-2 gap-x-8 gap-y-12 pt-12 md:grid-cols-4">
          <div className="col-span-2 md:col-span-1">
            <p className="mb-5 font-serif text-xl font-medium text-wine-950">The note</p>
            <p className="text-sm leading-6 text-wine-600">
              Premium intimate apparel with discreet shopping and curated essentials.
            </p>
          </div>

          <div>
            <p className="mb-5 font-serif text-xl font-medium text-wine-950">Shop</p>
            <ul className="space-y-3 text-sm text-wine-600">
              {[['The full edit', '/collections/all'], ['Private sale', '/sale'], ['Hosiery', '/collections/hosiery']].map(([label, href]) => (
                <li key={label}>
                  <Link href={href} className="transition hover:text-wine-950">{label}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="mb-5 font-serif text-xl font-medium text-wine-950">Guidance</p>
            <ul className="space-y-3 text-sm text-wine-600">
              {[['Size Guide', '/pages/size-guide'], ['Fulfillment Notes', '/pages/shipping'],
                ['Returns', '/pages/returns'], ['FAQ', '/pages/faq'],
                ['Track Order', '/track'], ['Contact Us', '/pages/contact']].map(([label, href]) => (
                <li key={label}>
                  <Link href={href} className="transition hover:text-wine-950">{label}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="mb-5 font-serif text-xl font-medium text-wine-950">Your account</p>
            <ul className="space-y-3 text-sm text-wine-600">
              {accountLinks.map(([label, href]) => (
                <li key={label}>
                  <Link href={href} className="transition hover:text-wine-950">{label}</Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-3 pt-8 text-xs text-wine-600 md:flex-row md:items-center">
          <p>© {new Date().getFullYear()} Self Love. All rights reserved.</p>
          <div className="flex gap-5">
            <Link href="/pages/privacy" className="hover:text-wine-950 transition">Privacy Policy</Link>
            <Link href="/pages/terms" className="hover:text-wine-950 transition">Terms of Service</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
