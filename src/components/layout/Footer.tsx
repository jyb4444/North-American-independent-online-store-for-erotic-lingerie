'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useState } from 'react';
import { Mail } from 'lucide-react';

function NewsletterForm() {
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'success' | 'error'>('idle');
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setState('sending');
    setError('');
    try {
      const response = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await response.json().catch(() => ({})) as { error?: string };
      if (!response.ok) throw new Error(data.error || 'Could not join right now. Please try again.');
      setState('success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not join right now. Please try again.');
      setState('error');
    }
  }

  if (state === 'success') {
    return (
      <p role="status" aria-live="polite" className="text-xs text-gold-400">
        You&rsquo;re on the list. Welcome to Self Love.
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} aria-busy={state === 'sending'} className="mt-2 flex flex-col gap-2">
      {state === 'error' && <p role="alert" className="border border-crimson-400 bg-red-50 p-2 text-xs text-crimson-600">{error}</p>}
      <div className="flex gap-2">
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          placeholder="your@email.com"
          className="min-w-0 flex-1 bg-wine-900 px-3 py-3 text-sm text-ivory placeholder-ivory-dim focus:outline-none transition-colors"
        />
        <button
          type="submit"
          disabled={state === 'sending'}
          className="flex-shrink-0 bg-crimson-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-crimson-700 disabled:opacity-50"
        >
          {state === 'sending' ? 'Joining…' : 'Join'}
        </button>
      </div>
      <p className="text-xs text-wine-600">Sent discreetly. Unsubscribe anytime.</p>
    </form>
  );
}

export default function Footer() {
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
            <div className="mt-6">
              <p className="mb-1 flex items-center gap-2 text-sm font-medium text-wine-950">
                <Mail size={14} /> Private access
              </p>
              <NewsletterForm />
            </div>
          </div>

          <div>
            <p className="mb-5 font-serif text-xl font-medium text-wine-950">Shop</p>
            <ul className="space-y-3 text-sm text-wine-600">
              {[['The full edit', '/collections/all'], ['Private sale', '/sale'], ['Hosiery', '/collections/hosiery']].map(([label, href]) => (
                <li key={label}>
                  <Link href={href} className="transition hover:text-gold-400">{label}</Link>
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
                  <Link href={href} className="transition hover:text-gold-400">{label}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="mb-5 font-serif text-xl font-medium text-wine-950">Your account</p>
            <ul className="space-y-3 text-sm text-wine-600">
              {[['My Account', '/account'], ['Order History', '/account/orders'],
                ['Return Items', '/returns'],
                ['Track Package', '/track'],
                ['Gift Cards', '/pages/gift-card'],
                ['Referral Program', '/pages/referral']].map(([label, href]) => (
                <li key={label}>
                  <Link href={href} className="transition hover:text-gold-400">{label}</Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-3 pt-8 text-xs text-wine-600 md:flex-row md:items-center">
          <p>© {new Date().getFullYear()} Self Love. All rights reserved.</p>
          <div className="flex gap-5">
            <Link href="/pages/privacy" className="hover:text-gold-400 transition">Privacy Policy</Link>
            <Link href="/pages/terms" className="hover:text-gold-400 transition">Terms of Service</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
