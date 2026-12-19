import type { Metadata } from "next";
import { Anek_Devanagari, Anek_Latin } from "next/font/google";
import { connection } from "next/server";
import "./home.css";

/**
 * A sample of a new look for the homepage (not in legacy, 2026-12-19), at /home-preview.
 * It has its own root layout, font and stylesheet, so nothing here reaches the live site.
 * Not linked from anywhere and kept out of search engines.
 */
export const instant = false;

const latin = Anek_Latin({ subsets: ["latin"], axes: ["wdth"], display: "swap", variable: "--font-anek" });
const hindi = Anek_Devanagari({ subsets: ["devanagari"], display: "swap", preload: false, variable: "--font-anek-hi" });

export const metadata: Metadata = { title: "Bodhira.ai, new homepage sample", robots: { index: false, follow: false } };

export default async function PreviewLayout({ children }: { children: React.ReactNode }) {
  await connection();
  return (
    <html lang="en" className={`${latin.variable} ${hindi.variable}`}>
      <body>{children}</body>
    </html>
  );
}
