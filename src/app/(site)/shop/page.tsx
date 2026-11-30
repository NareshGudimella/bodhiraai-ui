import type { Metadata } from "next";
import { connection } from "next/server";
import { CIcon } from "@/components/site/kit-content-icons";
import { LIST, PAGE, badge, section } from "@/components/site/kit-content-ui";
import { PageHero } from "@/components/site/page-hero";
import { SeoSchema } from "@/components/site/seo-schema";
import { cx } from "@/components/site/ui";
import { RevealOnScroll } from "@/components/site/site-enhance";
import { siteMetadata } from "@/lib/site";
import { getChrome } from "@/lib/site-api";

/** Renders per request and may block, like the site layout (see its note). */
export const instant = false;

/** The theme's demo products, as they were: [image key, author, title, old price, price]. */
const PRODUCTS: [string, string, string, string, string][] = [
  ["assets/img/shop/shop-1.png", "Andrew Collins", "The Creator Mindset", "$170.00", "$147.00"],
  ["assets/img/shop/shop-2.png", "James Parker", "The Phoenix Encounter", "$330.00", "$277.00"],
  ["assets/img/shop/shop-3.png", "Ethan Thompson", "The Untapped Force...", "$250.00", "$157.00"],
  ["assets/img/shop/shop-4.png", "William Bennett", "Own Your Authority", "$80.00", "$57.00"],
  ["assets/img/shop/shop-6.png", "James Parker", "The Phoenix Encounter", "$330.00", "$277.00"],
  ["assets/img/shop/shop-7.png", "Ethan Thompson", "The Untapped Force...", "$250.00", "$157.00"],
  ["assets/img/shop/shop-8.png", "William Bennett", "Own Your Authority", "$80.00", "$57.00"],
  ["assets/img/shop/shop-5.png", "Andrew Collins", "The Creator Mindset", "$170.00", "$147.00"],
];

/** Cover colourways for the typographic book covers: one per title, so a repeated book looks the same. */
const TONES = [
  "bg-[radial-gradient(80%_60%_at_100%_0%,rgba(226,184,115,.35),transparent_60%),var(--grad-maroon)] text-white",
  "bg-[linear-gradient(160deg,#F0D29C,#C49560_70%,#A8763F)] text-maroon-deep",
  "bg-[radial-gradient(70%_50%_at_0%_100%,rgba(226,184,115,.3),transparent_60%),linear-gradient(160deg,#3A2A2E,#1E1416)] text-white",
  "bg-[linear-gradient(160deg,#FFFBF5,#EFDDBF)] text-maroon",
] as const;

const TITLES = [...new Set(PRODUCTS.map((p) => p[2]))];


export async function generateMetadata(): Promise<Metadata> {
  // Theme demo page: kept out of search results and the sitemap (SEO: not in legacy).
  return siteMetadata("/shop", "Product Page · Bodhira.ai", { noindex: true, description: "Products from Bodhira.ai." });
}

/**
 * Legacy resources/views/shop.blade.php (the theme's demo shop), redesigned in
 * 2026 with the page design kit (not in legacy; docs/site-design-kit.md). Same
 * eight demo products and prices. The "#" cart / wishlist / quick-view and
 * pagination links, the result count and the sort control (none wired to
 * anything; the theme never had a shop) are removed (not in legacy, 2026-11-30). The theme's product images are grey
 * placeholders, so each card shows a typographic book cover unless the Site
 * Image Manager has a replacement for its key (`assets/img/shop/shop-N.png`).
 * Compliance pass (not in legacy, 2026-11-22): the invented five-star
 * "(15 Reviews)" line on every product is gone.
 * Differences from legacy: product
 * titles are no longer links to the theme's missing /shop-details page (a 404).
 * Tailwind since the migration's phase 2 (was `.bh-page` kit classes and
 * site-ui-content.css).
 */
export default async function ShopPage() {
  await connection();
  const { images } = await getChrome();
  return (
    <div className={PAGE}>
      <SeoSchema path="shop" />

      <PageHero eyebrow="Shop" title="Product" highlight="Page" breadcrumbs={[{ label: "Product Page" }]} />

      {/* 24px under the centred hero (no photo), not the usual section padding */}
      <section className={cx(section("cream", { flushTop: true }), "pt-6")} aria-labelledby="shop-products">
        <div className="site-container">
          <h2 id="shop-products" className="sr-only">Products</h2>
          {/* not in legacy (2026-11-30): the fake "Showing 1–12 of 88 results" and the unwired sort select are gone (no shop behind them) */}

          <ul className={cx(LIST, "grid grid-cols-4 gap-6 *:min-w-0 max-xl:grid-cols-3 max-lg:grid-cols-2 max-sm:gap-3")}>
            {PRODUCTS.map(([key, author, title, was, price], i) => {
              const photo = images[key];
              const tone = TONES[TITLES.indexOf(title) % TONES.length];
              return (
                <li
                  key={i}
                  className="group/product flex h-full flex-col overflow-hidden rounded-lg border border-line bg-white shadow-xs [transition:transform_.3s_var(--ease-bh),box-shadow_.3s_var(--ease-bh)] hover:[transform:translateY(-4px)] hover:shadow-lg"
                  data-reveal
                >
                  <div className="relative grid aspect-[4/4.4] place-items-center overflow-hidden bg-[linear-gradient(160deg,#FBF3E6,#F3E2C6)] px-7 pt-7 pb-5 max-sm:px-4 max-sm:pt-5 max-sm:pb-3.5">
                    {photo ? (
                      <img src={photo} alt={title} width={400} height={520} loading="lazy" decoding="async" className="block max-h-full w-auto max-w-full rounded-[6px] shadow-md" />
                    ) : (
                      <span
                        className={cx(
                          "relative flex aspect-[2/3] w-[68%] flex-col justify-between rounded-[4px_10px_10px_4px] pt-[18px] pr-4 pb-4 pl-[22px] text-left max-sm:w-[76%] max-sm:pt-3 max-sm:pr-2.5 max-sm:pb-2.5 max-sm:pl-4",
                          "shadow-[inset_-6px_0_0_-2px_rgba(0,0,0,.14),0_24px_40px_-20px_rgba(42,14,19,.7),0_2px_6px_rgba(42,14,19,.18)]",
                          "[transform:perspective(900px)_rotateY(-8deg)] [transition:transform_.5s_var(--ease-bh)] group-hover/product:[transform:perspective(900px)_rotateY(0)] motion-reduce:[transform:none]",
                          "before:absolute before:top-0 before:bottom-0 before:left-1.5 before:w-0.5 before:bg-[rgba(255,255,255,.25)] before:content-['']",
                          tone,
                        )}
                        aria-hidden="true"
                      >
                        <span className="grid h-9 w-9 place-items-center rounded-full border-[1.5px] border-current opacity-85 max-sm:h-7 max-sm:w-7"><CIcon name="bookOpen" size={22} /></span>
                        <span className="text-[17px] leading-[1.15] font-extrabold tracking-[-.02em] text-balance max-sm:text-[13.5px]">{title.replace(/\.+$/, "")}</span>
                        <span className="text-[11px] font-bold tracking-[.12em] uppercase opacity-80 max-sm:text-[9px]">{author}</span>
                      </span>
                    )}
                    <span className={badge("maroon", undefined, "absolute top-3.5 left-3.5 z-2 max-sm:hidden")}>{author}</span>
                    {/* not in legacy (2026-11-30): the "#" cart / wishlist / quick-view buttons are gone (no shop behind them) */}
                  </div>
                  <div className="px-5 pt-[18px] pb-[22px] max-sm:p-3.5">
                    <h3 className="m-0 mb-2 font-sans text-[17px] leading-[1.2] font-bold tracking-[-.01em] text-ink transition-none max-sm:text-[15px]">{title}</h3>
                    <p className="mt-2.5 mb-0 flex items-baseline gap-2 font-sans text-base leading-[1.65] font-normal text-body tabular-nums">
                      <s aria-label={`Was ${was}`} className="text-[14px] text-muted">{was}</s> <strong className="text-[20px] font-extrabold tracking-[-.02em] text-maroon">{price}</strong>
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>

          {/* not in legacy (2026-11-30): the fake "#" pagination is gone (all eight demo products fit one page) */}
        </div>
      </section>

      <RevealOnScroll />
    </div>
  );
}
