/**
 * Plain JavaScript (.mjs) on purpose: hosts whose Linux is too old for Next's native compiler
 * (glibc < 2.29) fall back to its WebAssembly build, which can't load a TypeScript config.
 * Tailwind runs through PostCSS (postcss.config.mjs), which both webpack and Turbopack use.
 */
import { securityHeaders } from "./security-headers.mjs";

/** @type {import("next").NextConfig} */
const nextConfig = {
  cacheComponents: true,
  experimental: {
    // Next has one limit for every Server Action and route body; it can't be set per route.
    // It is the biggest real upload: lesson videos, 200 MB (the API's limit, as in legacy), plus
    // multipart overhead. The Worker (worker/body-limit.ts) holds every other path
    // to what its forms need (12 MB by default); see DEPLOY.md "Request body limits".
    // security: not in legacy
    serverActions: { bodySizeLimit: '205mb' },
    // proxy.ts runs on page routes and buffers request bodies; past this limit the body is truncated.
    proxyClientMaxBodySize: '205mb',
    // app/global-not-found.tsx: the site's 404 page for URLs that match no route (two root
    // layouts, so there is no single not-found.tsx for them). SEO: not in legacy.
    globalNotFound: true,
  },
  partialPrefetching: true,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  // Legacy Route::redirect()s (302). The two public pages that moved for good answer
  // 301 so search engines pass their ranking to the new URL (SEO: not in legacy).
  // The rest stay 302: entry points to sign-in areas, and dashboard URLs behind
  // login (not crawled, and a cached 301 couldn't be undone if a URL comes back).
  async redirects() {
    return [
      { source: "/web-admin", destination: "/website/login", statusCode: 302 },
      { source: "/admin/cms", destination: "/website/login", statusCode: 302 },
      { source: "/blog-details", destination: "/blog", statusCode: 301 },
      { source: "/signin", destination: "/login", statusCode: 301 },
      // Legacy dashboard URLs that moved in the port, so old bookmarks still land
      // (not in legacy). Role-dependent ones (/notifications, /chat,
      // /account/settings) are in proxy.ts.
      ...[
        ["/admin/users/create", "/users/new"],
        ["/admin/users/:id/edit", "/users/:id"],
        ["/admin/classes/create", "/classes"],
        ["/super/plans/create", "/plans/new"],
        ["/super/plans/:id/edit", "/plans/:id"],
        ["/super/schools/create", "/institutions/new"],
        ["/super/schools/:id/edit", "/institutions/:id"],
        // Renamed with the page title (2026-11-29, not in legacy).
        ["/super/schools", "/institutions"],
        ["/super/schools/:path+", "/institutions/:path+"],
        ["/super/syllabi/create", "/curriculum/new"],
        ["/super/syllabi/:id/edit", "/curriculum/:id"],
        // Renamed with the page title (2026-11-29, not in legacy).
        ["/super/syllabi", "/curriculum"],
        ["/super/syllabi/:path+", "/curriculum/:path+"],
        ["/admin/syllabi", "/curriculum"],
        ["/content/quizzes/:id/edit", "/quizzes/:id"],
        // The content library moved to /subjects and /quizzes (2026-11-29, not in legacy).
        ["/content", "/subjects"],
        ["/content/subjects/:id", "/subjects/:id"],
        ["/content/chapters/:path+", "/chapters/:path+"],
        ["/content/lessons/:path+", "/subjects/lessons/:path+"],
        ["/content/quizzes", "/quizzes"],
        ["/content/quizzes/:path+", "/quizzes/:path+"],
        ["/teacher/assignments/create", "/assignments/new"],
        ["/teacher/live/create", "/live-classes/new"],
        ["/teacher/quizzes/:id/analytics", "/quizzes/:id"],
        // Legacy keys these by submission, the port by assignment.
        ["/teacher/submissions/:id/grade", "/assignments"],
        ["/student/attempts/:id/result", "/quizzes/results/:id"],
        ["/cms/:resource(services|features|faqs|testimonials|team|categories|social)/create", "/website/:resource/new"],
        ["/cms/:resource(services|features|faqs|testimonials|team|categories|social)/:id/edit", "/website/:resource/:id"],
        ["/cms/pages/create", "/website/pages/new"],
        ["/cms/posts/create", "/website/posts/new"],
        // Legacy edits pages and posts by id; the port addresses them by slug.
        ["/cms/pages/:id/edit", "/website/pages"],
        ["/cms/posts/:id/edit", "/website/posts"],
      ].map(([source, destination]) => ({ source, destination, statusCode: /** @type {302} */ (302) })),
    ];
  },
};

export default nextConfig;
