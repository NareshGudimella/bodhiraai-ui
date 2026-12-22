import type { Metadata } from "next";
import { Hanken_Grotesk, Source_Serif_4 } from "next/font/google";
import { connection } from "next/server";
import "./home.css";

/**
 * A sample of a new look for the homepage (not in legacy, 2026-12-22), at /home-preview.
 * It has its own root layout, fonts and stylesheet, so nothing here reaches the live site.
 * Not linked from anywhere and kept out of search engines.
 */
export const instant = false;

const serif = Source_Serif_4({ subsets: ["latin"], axes: ["opsz"], display: "swap", variable: "--font-serif" });
const sans = Hanken_Grotesk({ subsets: ["latin"], display: "swap", variable: "--font-sans" });

export const metadata: Metadata = { title: "Bodhira.ai, new homepage sample", robots: { index: false, follow: false } };

export default async function PreviewLayout({ children }: { children: React.ReactNode }) {
  await connection();
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable}`}>
      <body>{children}</body>
    </html>
  );
}
