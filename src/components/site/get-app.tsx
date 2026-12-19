import { headers } from "next/headers";
import { api } from "@/lib/api";
import type { BrandTheme } from "@/lib/brand-theme";
import { appLoginUrl, SLUG_RE } from "@/lib/get-app";
import { getChrome } from "@/lib/site-api";
import { PageHero } from "./page-hero";
import { BTN_FOCUS, P_BODY, section } from "./kit-content-ui";
import { cx } from "./ui";

type Branding = { slug: string; name: string; logo: string | null; theme: BrandTheme };

const STEPS = [
  ["Get the app", "Install Bodhira from Google Play or the App Store."],
  ["Sign in", "Use the email, phone or username you already have, or create a student account."],
  ["Start learning", "Lessons, tests, live classes and your AI tutor are in your pocket."],
];

/**
 * not in legacy (2026-12-05): the page /get-app[/<school>] shows when the visitor isn't on a phone with a published
 * store listing (proxy.ts redirects those). A branded school (login branding on) gets its logo, name and colours;
 * an unknown or switched-off school gets the plain page. The ?ref code is kept by proxy.ts.
 */
export async function GetApp({ slug }: { slug: string | null }) {
  const [{ settings }, branding, ua] = await Promise.all([
    getChrome(),
    slug && SLUG_RE.test(slug)
      ? api<Branding>(`/schools/${encodeURIComponent(slug)}/login-branding`, { token: null }).catch(() => null)
      : null,
    headers().then((h) => h.get("user-agent") ?? ""),
  ]);
  const phone = /Android|iPhone|iPad|iPod/i.test(ua);
  const name = branding?.name ?? "Bodhira";
  const sign = branding ? `/login/${branding.slug}` : "/login";
  // The stores' official badges: don't recolour or redraw them (both brand guidelines).
  const stores = [
    ["Google Play", "Get it on Google Play", settings["app.android_url"], "/assets/img/store/google-play.png", 175],
    ["App Store", "Download on the App Store", settings["app.ios_url"], "/assets/img/store/app-store.svg", 156],
  ] as const;
  const t = branding?.theme;
  const style = t
    ? ({ "--color-maroon": t.brand, "--grad-maroon": `linear-gradient(135deg, ${t.brand_mid}, ${t.brand})`, "--color-gold": t.primary, "--color-gold-bright": t.primary_light } as React.CSSProperties)
    : undefined;
  return (
    <div style={style}>
      <PageHero
        eyebrow={
          branding?.logo ? (
            <span className="inline-flex items-center gap-2">
              <img src={branding.logo} alt="" className="h-8 w-auto max-w-[120px] object-contain" />
              {name}
            </span>
          ) : (
            "Mobile app"
          )
        }
        title={`Get the ${name}`}
        highlight="app"
        lead={`Learn on your phone. Install the ${name} app, then sign in with your account.`}
        breadcrumbs={[{ label: "Get the app" }]}
        actions={stores.map(([store, label, url, badge, width]) => {
          const live = typeof url === "string" && url;
          const img = <img src={badge} alt={live ? label : store} width={width} height={52} className="block h-[52px] w-auto" />;
          return live ? (
            <a key={store} href={url} className={cx("inline-flex justify-center rounded-lg", BTN_FOCUS)}>{img}</a>
          ) : (
            <span key={store} className="inline-flex flex-col items-center gap-1.5">
              {img}
              <span className="text-sm font-semibold text-ink">Coming soon</span>
            </span>
          );
        })}
      >
        <p className={cx(P_BODY, "m-0 flex flex-wrap justify-center gap-x-6 gap-y-2")}>
          <a href={sign} className="font-semibold text-maroon underline underline-offset-4">Sign in on the web</a>
          {phone && branding && (
            <a href={appLoginUrl(branding.slug)} className="font-semibold text-maroon underline underline-offset-4">Already have the app? Open it</a>
          )}
        </p>
      </PageHero>
      <section className={section("cream")} aria-labelledby="get-app-how">
        <div className="site-container">
          <h2 id="get-app-how" className="m-0 mb-8 text-center font-sans text-[28px] leading-tight font-extrabold text-ink">How it works</h2>
          <ol className="m-0 grid list-none grid-cols-3 gap-6 p-0 max-md:grid-cols-1">
            {STEPS.map(([title, text], i) => (
              <li key={title} className="rounded-3xl border border-line bg-white p-6 shadow-xs">
                <span className="mb-3 grid size-9 place-items-center rounded-full bg-grad-maroon text-sm font-bold text-white">{i + 1}</span>
                <h3 className="m-0 mb-2 font-sans text-lg font-bold text-ink">{title}</h3>
                <p className={cx(P_BODY, "m-0")}>{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </div>
  );
}
