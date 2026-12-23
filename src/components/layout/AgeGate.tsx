'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';
import { track } from '@/lib/analytics';
import { AGE_COOKIE, AGE_VERIFIED_EVENT, isAgeVerified } from '@/lib/popups';

const COOKIE_DAYS = 30;

function setAgeCookie() {
  const expires = new Date(Date.now() + COOKIE_DAYS * 864e5).toUTCString();
  // SameSite=Strict prevents CSRF; Secure added in production via HSTS
  document.cookie = `${AGE_COOKIE}=1; expires=${expires}; path=/; SameSite=Strict`;
}

/**
 * Rendered on the server, so the gate is in the HTML before any JavaScript runs (no flash of
 * content, and visitors without JavaScript cannot skip it). Verified visitors never see it:
 * an inline <head> script marks <html data-age-verified> before first paint (CSS hides the
 * gate), and it is removed from the DOM once hydrated.
 */
export default function AgeGate() {
  const [show, setShow] = useState(true);

  useEffect(() => {
    const id = window.setTimeout(() => {
      if (isAgeVerified()) setShow(false);
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  function handleConfirm() {
    setAgeCookie();
    track.ageGatePassed();
    setShow(false);
    window.dispatchEvent(new Event(AGE_VERIFIED_EVENT));
  }

  function handleDeny() {
    track.ageGateDenied();
    window.location.href = 'https://www.google.com';
  }

  return (
    // initial={false}: render the visible state on the server instead of fading in after hydration.
    <AnimatePresence initial={false}>
      {show && (
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="age-gate fixed inset-0 z-[9999] grid bg-wine-950 lg:grid-cols-[42%_58%]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="age-gate-title"
          data-blocking-modal
        >
          <div className="hidden bg-crimson-600 p-10 text-white lg:flex lg:flex-col lg:justify-between">
            <p className="font-serif text-2xl">Self Love</p>
            <p className="max-w-md font-serif text-6xl font-medium leading-[1.02] tracking-[-0.05em]">A private place to choose for yourself.</p>
            <p className="text-sm text-white/75">Discreet by design.</p>
          </div>

          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24 }}
            className="relative flex w-full max-w-xl flex-col justify-center px-7 py-12 text-left sm:px-12 lg:mx-auto lg:px-16"
          >
            <Image
              src="/logo.png"
              alt="Self Love"
              width={72}
              height={72}
              className="mb-8 h-16 w-16 rounded-full object-cover"
            />
            <p className="mb-3 text-sm font-medium text-crimson-600">Before you enter</p>
            <h2 id="age-gate-title" className="max-w-lg font-serif text-5xl font-medium leading-[1.05] tracking-[-0.04em] text-ivory sm:text-6xl">This edit is for adults.</h2>
            <p className="mb-8 mt-6 max-w-md text-base leading-7 text-ivory-muted">
              Self Love contains intimate apparel and adult-oriented content. By entering, you confirm that you are at least 18 years old.
            </p>

            <div className="flex flex-col gap-3">
              <button onClick={handleConfirm}
                className="min-h-12 w-full bg-crimson-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-crimson-700">
                I am 18 or older — enter Self Love
              </button>
              <button onClick={handleDeny}
                className="min-h-11 w-full py-2 text-sm text-ivory-dim underline decoration-wine-600 underline-offset-4 transition hover:text-ivory">
                I am under 18 — leave this site
              </button>
            </div>
            <p className="mt-5 text-xs leading-5 text-ivory-dim">
              Your choice is remembered on this device for {COOKIE_DAYS} days.
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
