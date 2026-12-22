import type { Metadata } from "next";
import { Hanken_Grotesk, Source_Serif_4 } from "next/font/google";
import { connection } from "next/server";
import { SiteAnalytics } from "@/components/site/analytics";
import { DunsFloatingSeal } from "@/components/site/duns-seal";
import { SiteSchema } from "@/components/site/site-schema";
import { Cookies } from "./cookies";
import "./home.css";

/**
 * The redesigned homepage (not in legacy, 2026-12-22). Always at /home-preview; proxy.ts also shows it at /
 * while Web Studio → Settings → Home page → "Use the new homepage design" is on (off = the original (site) page).
 * Its own root layout, fonts and stylesheet, plus the site layout's analytics, JSON-LD and cookie banner.
 */
export const instant = false;

const serif = Source_Serif_4({ subsets: ["latin"], axes: ["opsz"], display: "swap", variable: "--font-serif" });
const sans = Hanken_Grotesk({ subsets: ["latin"], display: "swap", variable: "--font-sans" });

export const metadata: Metadata = { metadataBase: new URL(process.env.SITE_URL ?? "http://localhost:3000") };

export default async function PreviewLayout({ children }: { children: React.ReactNode }) {
  await connection();
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable}`}>
      <body>
        <SiteAnalytics />
        <SiteSchema />
        {children}
        <Cookies />
        <DunsFloatingSeal />
      </body>
    </html>
  );
}
