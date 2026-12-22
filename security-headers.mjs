/**
 * Legacy SecurityHeaders middleware, on every response. The CSP is legacy's
 * (lesson video is our own encrypted HLS from this origin: no extra hosts). It applies to production
 * builds only, because `next dev` needs eval, which it blocks. HSTS likewise
 * (legacy: secure or non-local requests). Legacy's cdnjs entries (Font Awesome) are gone:
 * the marketing site draws its icons as inline SVG since the Tailwind migration (not in legacy).
 *
 * Used by next.config.mjs (every response of the Next server) and by
 * scripts/cf-assets-headers.mjs (static files on Cloudflare, which Workers
 * static assets serve without the Next server). Plain .mjs, like next.config.mjs.
 */
/**
 * not in legacy (2026-11-29): signed-in pages load their data in the browser, straight from the API at
 * NEXT_PUBLIC_API_URL (a Cloudflare-proxied API host; lib/browser-api.ts). Its origin joins connect-src.
 */
const browserApiOrigin = (() => {
  try {
    return process.env.NEXT_PUBLIC_API_URL ? new URL(process.env.NEXT_PUBLIC_API_URL).origin : "";
  } catch {
    return "";
  }
})();

export const LEGACY_CSP = [
  "default-src 'self'",
  "img-src 'self' data: blob: https:",
  "media-src 'self' blob: https:",
  "font-src 'self' data: https://fonts.gstatic.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  // 'unsafe-inline' stays for now: Next's inline bootstrap/RSC scripts and the appearance script need it.
  // Moving to per-request nonces is a later task. security: not in legacy
  `script-src 'self' 'unsafe-inline' https://checkout.razorpay.com https://www.googletagmanager.com https://www.google-analytics.com https://connect.facebook.net https://static.cloudflareinsights.com`,
  // GA4 also reports to regional *.analytics.google.com hosts; the Pixel posts to facebook.com
  // (both load only after cookie consent, components/site/consent-analytics.tsx; not in legacy).
  // api.bodhiraai.com: the browser PUTs lesson videos straight to the API's own host (DNS-only, no Cloudflare
  // body cap). Hard-coded: this plain .mjs has no config for the API origin (not in legacy).
  // Cloudflare Web Analytics: Cloudflare injects its cookieless beacon (static.cloudflareinsights.com)
  // and it reports to cloudflareinsights.com.
  `connect-src 'self' https://api.razorpay.com https://www.google-analytics.com https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com https://www.facebook.com https://api.bodhiraai.com https://cloudflareinsights.com${browserApiOrigin ? ` ${browserApiOrigin}` : ""}`,
  // Embeds: Razorpay checkout, the contact map (Google Maps), the homepage/popup video (YouTube, no-cookie),
  // and D&B's live D-U-N-S seal (dunsregistered.dnb.com redirects to profiles.dunsregistered.com). security: not in legacy
  "frame-src 'self' https://api.razorpay.com https://www.google.com https://www.youtube-nocookie.com https://www.youtube.com https://dunsregistered.dnb.com https://profiles.dunsregistered.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self' https://api.razorpay.com https://checkout.stripe.com",
].join("; ");

export const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "X-XSS-Protection", value: "0" },
  ...(process.env.NODE_ENV === "production"
    ? [
        { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
        { key: "Content-Security-Policy", value: LEGACY_CSP },
      ]
    : []),
];
