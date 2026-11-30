<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# bodhiraai-ui

Next.js 16 frontend replacing the legacy Laravel Blade UI. It talks only to bodhiraai-api; there's no direct DB access. Workspace rules: [../AGENTS.md](../AGENTS.md). Migration status: [../docs/migration-plan.md](../docs/migration-plan.md).

## Layout

| Path | Purpose |
|---|---|
| `src/lib/api.ts` | Server-only `api<T>(path, {method, body, token})` (returns `data`) and `apiEnvelope<T>` (`data` + `meta`). Both throw `ApiError(message, status, code, errors)` |
| `src/lib/load.ts` | `load<T>(path)` for pages: API 404/403 → `notFound()`, 402 → `/paywall`. `paywallOn402(e)` does the same in Server Actions' `catch`. Dashboards' error pages: `app/(app)/error.tsx`, `app/(app)/not-found.tsx`, `app/global-error.tsx` |
| `src/lib/teacher-api.ts`, `parent-api.ts`, `inbox-api.ts` | Typed reads per area (inbox = chat + notifications) |
| `src/lib/teacher-actions.ts`, `inbox-actions.ts`, `action-result.ts` | Server Actions; form actions return `FormState` (`message`, Laravel `errors`, submitted `values`) and call `refresh()` or `redirect()` on success |
| `src/components/inbox/` | Notifications list, chat list and thread; shared by the role routes |
| `src/components/account/` | Shared settings page (profile with avatar, password) for every role |
| `src/components/form.tsx` | `Field` (label + first error), `inputClass`, `FormMessage` |
| `src/lib/student-api.ts` | Typed reads for `/student/*`. A 404 becomes `notFound()`. Follow this pattern (`<role>-api.ts`) for other roles |
| `src/lib/student-actions.ts` | Server Actions for client components (save progress, quizzes, AI chat) |
| `src/lib/media.ts`, `media-browser.ts` | `mediaUrl()` / `mediaUrlBrowser()`: a stored file value as a link (uploads are full R2/S3 URLs or signed `/files` links). Legacy-app files (`/media/...`, `/cloud/...`) are not carried over: null (2026-11-30) |
| `src/lib/signed-file.ts` | Private uploads arrive as short-lived signed links (`<site>/files/<key>?exp&sig`; `localhost:4000` in dev): `isSignedFileUrl()`, `fileNameOf()`. Client-safe |
| `src/components/lesson-video.tsx`, `src/lib/playback-actions.ts` | Lesson video for every role that may play it: `playback === 'hls'` → `lessonPlayback()` (Server Action, `GET /lessons/{id}/playback`) and `components/hls-player.tsx` (hls.js, native HLS on Safari; refetches the URL before `expires_at`; moving watermark inside the fullscreen container; contract: docs/video-hls-contract.md); otherwise `<video>` without download, PiP or context menu |
| `src/lib/session.ts` | httpOnly cookies `bodhira_token` (API token) and `bodhira_role` (a redirect hint only) |
| `src/lib/dal.ts` | `getCurrentUser()` (GET /auth/me, memoised per request), `requireRole(...)`, `requireStudent()` (role plus paywall → `/paywall`) |
| `src/lib/auth-actions.ts` | Server Actions `login`, `logout`, `sendResetLink`, `resetPassword` |
| `src/lib/i18n.ts`, `src/lib/lang/` | Legacy localisation: `getT()` (`__()` for the request: cookie `bodhira_locale`, then `users.locale`, then English), dictionaries copied from legacy. `/locale/[locale]` switches. Wrap only strings that exist in the legacy dictionaries; link to the switch with `<a>`, not `<Link>` (prefetch would switch) |
| `src/lib/roles.ts` | Role → home path (legacy redirects; sales, accounts, seo and branch_manager are not in legacy: docs/roles-contract.md), role labels, and the role groups shared by `ROLE_AREAS` and each page's `requireRole()` (`SUPER_ONLY`, `MONEY`, `STAFF_ALL`, `LEADS`, `CONTENT`, `WEBSITE`, `ADMIN_ONLY`). Areas several roles share pick the sidebar with `super/nav.ts` `navFor()` |
| `src/proxy.ts` | Optimistic cookie-only redirects: signed out → `/login`, another role's dashboard → your own (Next 16 renamed middleware to proxy). Also the one API call: a missing `/blog/{slug}` gets the site's 404 page (`/site-404`, fetched through `lib/self-fetch.ts`: the `WORKER_SELF_REFERENCE` binding on Cloudflare, `127.0.0.1:$PORT` under `next start`) with a real 404 status |
| `src/components/list-tools.tsx` | `FilterBar` (GET form), `FilterInput`, `FilterSelect`, `Pagination`, `toParams()` for paginated admin lists |
| `src/components/client-shell.tsx` | Role dashboard frame, built in the browser (2026-11-29): layouts render `<ClientShell shell="<area>">`; each area's roles, title and sidebar are in its `SHELLS` entry (navs in `<role>/nav.ts`). `useShell()` gives pages `{ user, t }`. Browser-loaded pages use `lib/browser-api.ts` + `lib/use-browser-data.ts` (pattern: `teacher/grading/grading-client.tsx`) |
| `src/components/ui.tsx` | `PageHeader`, `Card`, `Stat`, `ProgressBar`, `Pill`, `Empty`, button classes |
| `src/app/(app)/<role>/` | `student`, `teacher`, `parent` (Phases 1–3), `admin`, `super` (Phase 4; `super/mail-settings` is a page not in legacy: SMTP settings and a test email, via `superApi.mailSettings()` and the `saveMailSettings` / `sendTestMail` actions; `super/integrations` does the same for storage, SMS, payments and AI, driven by `lib/integrations-spec.ts` and the `saveIntegration` / `clearIntegrationSecret` / `testIntegration` actions); `cms` (the Web Studio). `src/app/(app)/(library)/` is the super admin's content library: `subjects/` (`/subjects`, with `/subjects/chapters/…` and `/subjects/lessons/…`) and `quizzes/` (`/quizzes`). Legacy URL `/content` (not in legacy: renamed 2026-11-29; `/content/*` redirects in `next.config.mjs`); owners set in `ROLE_AREAS`, sidebar shared via `super/nav.ts`. Chat and notifications live under each role (`/teacher/chat`, `/parent/notifications`, …) |
| `src/lib/billing-api.ts`, `src/lib/billing-actions.ts` | Phase 5 billing: pricing, sign-up, paywall, checkout, invoices, school billing, manual grants |
| `src/lib/flash.ts`, `src/components/flash.tsx` | One-shot status message across a redirect (Laravel `->with('status')`): `setFlash()` in a Server Action, `<Flash />` shows it once (every dashboard renders it) |
| `src/lib/money.ts` | `paise()`/`rupees()` (PHP `number_format`, Western grouping, as the billing views print it), `mjY()`/`mj()` dates |
| `src/app/(app)/(auth)/register/student`, `src/app/(app)/paywall`, `src/app/(app)/checkout`, `src/app/(app)/billing` | B2C sign-up (guest only; pricing is a marketing page in `(site)`), the paywall, B2C checkout and the thank-you page (outside the paywall gate), gateway return pages |
| `src/app/(app)/cms/(studio)/`, `src/lib/cms-api.ts`, `src/lib/cms-actions.ts` | Phase 6a Web Studio (super admin and content manager; the seo role reaches only the website-content pages and the `seo` settings group, sales the leads, accounts the company/billing settings: `ROLE_AREAS`): dashboard, the seven collections (one dynamic `[resource]` route driven by the API's field schema), pages and sections, posts, menus, media, settings, leads (CSV exports are route handlers via `lib/csv-proxy.ts`). `/web-admin/login` is the CMS sign-in (super, content manager, seo). `src/app/(app)/seo/` is the SEO panel (overview; its editors are the `/cms/*` pages, opened from the SEO sidebar). New not-in-legacy pages: `super/staff`, `super/direct-students`, `super/subscriptions`, `super/invoices`, `admin/branches` (+ a Branches tab on `super/institutions/[id]`, `components/branches/`, `lib/branch-actions.ts`) |
| `src/app/(site)/`, `src/components/site/`, `src/lib/site*.ts`, `public/assets/` | Phase 6b: the public marketing site, its own root layout and Tailwind stylesheet `app/(site)/site.css` (+ `site-blog.css`, `site-forms.css`; the only CSS it loads, see docs/site-design-kit.md; `public/assets/` holds images only). Dashboards live in `src/app/(app)/`, with their own root layout and Tailwind. `lib/site-api.ts`: cached public data (tag `site`); `lib/site.ts`: `assetResolver()` (Site Image Manager overrides, else the bundled `/assets/...` file), `settingResolver()`, `siteMetadata()`; `lib/site-actions.ts` + `site-flash.ts`: lead forms with Laravel-style flash; no jQuery or icon font: the side menu, back to top, `.video-popup` dialog, the homepage video popup (`home-video.tsx`, from the `home.video_url` site setting: MP4 or YouTube; no URL, no play button) and cursor dot are React (`header-client.tsx`, `footer-client.tsx`, `video-popup.tsx`), icons are inline SVG (`icons.tsx`; CMS Font Awesome names map through `cmsIcon()` / `brandFor()`) |
| `worker/`, `wrangler.jsonc`, `open-next.config.ts`, `security-headers.mjs` | The Cloudflare Worker: `worker/index.ts` routes `/api/v1` and `/webhooks` to the API, serves signed `/files` from R2, enforces body limits, then hands the rest to the OpenNext handler. Tests in `worker/test/`. Security headers and `LEGACY_CSP` live in `security-headers.mjs` (pages via `next.config.mjs`, static files via `scripts/cf-assets-headers.mjs`) |
| `src/app/health`, `src/app/up` | Probes on the web domain: `/health` passes the API's `/health` through, `/up` is liveness only |
| `src/app/(app)/invoices/[invoice]/download/route.ts` | Route handler: streams the invoice PDF from the API with the session token |
| `src/app/(app)/student/live/[id]/join/route.ts` | Route handler: records the join through the API, then redirects to the meeting |
| `src/app/(app)/auth/handoff/` | Mobile-app hand-off: the page peeks at the code and asks for confirmation, the `confirmHandoff` action signs in, `failed/route.ts` flashes and goes to /login |

## Conventions

- **Clean URLs under `/app` (2026-11-29, not in legacy):** every signed-in page lives under `/app` (the public site keeps the other paths) and is linked without the role: `/app/dashboard`, `/app/classes/9-a`, `/app/chapters/<slug>`, `/app/institutions/<slug>`, `/app/website/posts`, `/app/checkout/…`. Sign-in pages stay at the root (`/login`, `/website/login`), as does the invoice download (`/invoices/<id>/download`). The page files stay in their role folders (`app/(app)/teacher/classes`, `app/(app)/super/plans`, `app/(app)/cms`); `src/lib/routes.ts` maps each clean URL to the page for the signed-in role, and `proxy.ts` rewrites to it and redirects the old URLs (`/super/plans` and `/plans` → `/app/plans`). Write links, `redirect()`s and `canonical()` bases as clean URLs; `PageProps<"…">`/`LayoutProps<"…">` and `ROLE_AREAS` keep the folder paths. A new page needs a rule in `routes.ts` (role-specific when two roles share a URL). Links the API sends (notifications, CMS dashboard) still use folder paths: pass them through `cleanPath()`.

- `cacheComponents` is on: anything that reads cookies, headers or searchParams must sit inside `<Suspense>`. Never await the session at the top level of a layout.
- Fetch data in Server Components or Server Actions through `api()`. Never call the API from the browser, and never expose the token to client code.
- Authorise in the page or layout with `requireRole()`. `proxy.ts` is only an optimistic redirect. Areas that belong to particular roles go in `ROLE_AREAS` (role lists; the longest prefix wins, e.g. `/cms` vs `/cms/images`); guest-only pages in `GUEST_ONLY`.
- `api()` forwards the visitor's `X-Forwarded-For`, user agent and referer, so API rate limits and lead records see the visitor, not this server. Call the API only through `api()`.
- Checkboxes: pair each with a hidden `0` input of the same name (legacy markup); the CMS actions keep the last value per name, as PHP does.
- Sidebar sections: give nav items a `group` to start a labelled section.
- Marketing pages (`(site)`): plain `<a>` links (full page loads), images through `asset("assets/...")` so overrides apply, `export const instant = false` and `await connection()` before data (they render per request; the build must not need the API). Don't put scripts that touch the DOM before hydration in pages. Style with Tailwind and the tokens in `site.css` (docs/site-design-kit.md, "Tailwind"). Web Studio actions call `updateTag('site')` after a save.
- Style with Tailwind using the brand tokens in `globals.css` (`brand`, `primary`, `page`, `card`, `ink`, `line`, …), which are ported from the legacy `app-web/styles.css`.
- Match the legacy screens' behaviour; see `../bodhiraai.com/resources/views/<role>/`.
- Client hooks that read the URL (`usePathname`, `useSearchParams`) must sit inside `<Suspense>`, or the build fails under `cacheComponents`.
- Every route segment that fetches data gets a `loading.tsx` (re-export the section's placeholder). Without one, client navigation between siblings blocks, and `next dev` logs "uncached data … outside of `<Suspense>`". Check new pages with `next dev` and expect zero such warnings.
- Effects must return nothing or a cleanup function. Use a block body for effects that call browser APIs: newer Chrome returns a Promise from `scrollIntoView()`, and an arrow-expression effect that returns it crashes when Next hides the page.
- File uploads: Server Actions forward the form with `forwardForm(form, fields, fileField)` (it drops the empty File an unused input sends); `api()` sends `FormData` as multipart. JSON-only endpoints must get a plain object, not `FormData`. Next has one body limit for the whole app, set to 205 MB in `next.config.mjs` (`serverActions.bodySizeLimit`, `proxyClientMaxBodySize`, since the proxy truncates bodies past its limit); the Worker enforces the per-path limits (`bodyLimit()` in `worker/body-limit.ts`, see DEPLOY.md), so a new upload form on a new path needs an entry there. On Cloudflare a Worker has 128 MB of memory, so large uploads through Server Actions don't fit (DEPLOY.md, "Known limits").
- After editing a Server Action, restart `next dev` before browser-testing it: dev can keep serving the previous action.
- Any route param or form value in an API path goes through `idSeg()` (digits, else 404) or `seg()` (one encoded segment) from `src/lib/api-path.ts`; `api()` also refuses paths with `..` or encoded separators. Any user-supplied redirect target goes through `safeNextPath()`.
- Redirects that need the API token (for example joining a meeting) are route handlers (`route.ts`), not client code.
- A page's `notFound()` gives a 200 in production builds (the prerendered shell is already sent). Where the status matters, decide in `proxy.ts` (see the blog post check). Check statuses with `next build && next start`, not `next dev`.
- Redirects answer 302, as Laravel's `redirect()` does: pass `302` to `NextResponse.redirect()` and `statusCode: 302` in `next.config.mjs` (Next defaults to 307). Exception (SEO: not in legacy): a public page that moved for good answers `301` (`/blog-details`, `/signin`).
- SEO (not in legacy): `siteMetadata(path, title, { description, noindex, canonical, type, image })` gives every marketing page an absolute canonical, Open Graph/Twitter tags and the branded share image (`public/assets/img/og/bodhira-og.jpg`); pages outside the site layout use `publicPageMetadata()` (`lib/page-meta.ts`). `app/robots.ts` and `app/sitemap.ts` (list new public pages in `PAGES`), Organization/WebSite JSON-LD in `components/site/site-schema.tsx`, BreadcrumbList from `Breadcrumbs`, `app/global-not-found.tsx` for unknown URLs. Analytics load only after cookie consent (`components/site/consent-analytics.tsx`).
- Forms: `useActionState(action)`. React resets uncontrolled inputs after an action runs, so return `failure(e, msg, form)` and give fields `defaultValue={state?.values?.x}` plus a matching `key`; otherwise a validation error wipes what the user typed. Show `state.errors.<field>[0]` under each field.
- Multi-column grids: put `[&>*]:min-w-0` on the grid, so a wide table or long title can't push the single-column mobile layout off-screen. Wide tables go in an `overflow-x-auto` container.
- Private files (avatars, logos, lesson files and thumbnails, assignment attachments, submissions) are signed links that expire (30 min): render them with plain `<img>`/`<a>`/`<iframe>` (not `next/image`), never put them in a `'use cache'` scope, show file names with `fileNameOf()`, and never prefill a URL input with one (edit forms leave URL fields blank and show "Uploaded file"). Content editors don't get a lesson video player. New third-party scripts or frames go in `LEGACY_CSP` (`security-headers.mjs`). security: not in legacy
- Client components never call the API directly. They call Server Actions, which use `api()` with the httpOnly token.
- Browser tests: Next keeps previously visited pages in the DOM as hidden `<Activity>` trees, so scope selectors to visible elements (for example `getByRole`, or `:visible`). After navigating, wait for the page's content, not just the URL, because the loading placeholder shows first.

## Commands

```bash
npm run dev          # :3000 (needs bodhiraai-api on API_URL)
npm run lint
npm run build        # next build --webpack; `npm run start` serves it locally
npm run test:worker  # worker/test (signed links, legacy keys, body limits)
npm run cf:build     # OpenNext Cloudflare build into .open-next/
npm run cf:preview   # the Worker in workerd on :8787 (needs .dev.vars, see .dev.vars.example)
```

`.env.local`: copy `.env.example` (`API_URL` for the Nest API, `SITE_URL` for canonical links).

Production: one Cloudflare Worker (`wrangler.jsonc`, entry `worker/index.ts`): the edge routing (API proxy, R2 files, signed `/files`, body limits) plus the Next.js app through the OpenNext adapter (`open-next.config.ts`; the Worker code has its own tsconfig, `npx tsc --noEmit -p worker`). See [DEPLOY.md](DEPLOY.md). Many isolates run at once and each may be recycled any time, so keep no per-process state; the `site` cache lives in R2 and the Durable Object tag cache, shared by all of them. Server code reads settings from `process.env` (the Worker's vars and secrets; `API_URL` is derived in `worker/index.ts`). `npm run build` (plain Next build, or `cf:build` when `WORKERS_CI` is set) + `npm run start` run it locally.
