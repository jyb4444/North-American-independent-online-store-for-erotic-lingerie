import type { NextConfig } from 'next';

// Origins from configuration, so the CSP follows the Supabase project and PostHog region in use
// (e.g. a local Supabase stack in tests, or an EU PostHog host).
function origin(url: string | undefined): string[] {
  try {
    return url ? [new URL(url).origin] : [];
  } catch {
    return [];
  }
}
const supabaseOrigins = origin(process.env.NEXT_PUBLIC_SUPABASE_URL);
const supabaseSocketOrigins = supabaseOrigins.map((value) => value.replace(/^http/, 'ws'));
const posthogOrigins = origin(process.env.NEXT_PUBLIC_POSTHOG_HOST);
const scriptSrc = process.env.NODE_ENV === 'production'
  ? "script-src 'self' 'unsafe-inline' https://us-assets.i.posthog.com https://app.posthog.com"
  : "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://us-assets.i.posthog.com https://app.posthog.com";

const CSP = [
  "default-src 'self'",
  scriptSrc,
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self'",
  ["img-src 'self' data: blob: https://images.unsplash.com https://placehold.co https://cdn.shopify.com https://*.googleusercontent.com https://img.clerk.com https://images.clerk.dev https://*.supabase.co", ...supabaseOrigins].join(' '),
  ["connect-src 'self' https://*.supabase.co wss://*.supabase.co https://us.i.posthog.com https://app.posthog.com https://us-assets.i.posthog.com", ...supabaseOrigins, ...supabaseSocketOrigins, ...posthogOrigins].join(' '),
  "frame-ancestors 'none'",
  "form-action 'self'",
].join('; ');

const nextConfig: NextConfig = {
  // E2E builds use a separate directory so they never clobber the dev/prod `.next`.
  distDir: process.env.NEXT_DIST_DIR || '.next',

  images: {
    remotePatterns: [
      { hostname: 'placehold.co' },
      { hostname: 'cdn.shopify.com' },
      { hostname: 'images.unsplash.com' },
      { hostname: 'img.clerk.com' },
      { hostname: 'images.clerk.dev' },
      { hostname: '*.googleusercontent.com' },
      // Supabase Storage — product images
      { hostname: 'ihxykadhxelkggewjjyt.supabase.co' },
    ],
  },

  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'Content-Security-Policy', value: CSP },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
        ],
      },
    ];
  },
};

export default nextConfig;
