import type { Metadata } from "next";
import { Geist_Mono, Inter } from "next/font/google";
import { APPEARANCE_SCRIPT } from "@/lib/appearance";
import "./globals.css";

// Inter for the dashboards (2026-11-29, was Geist); the marketing site keeps its own fonts.
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  axes: ["opsz"], // optical size: display-cut headings, text-cut body
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "Bodhira", template: "%s · Bodhira" },
  description: "Bodhira: AI-powered learning for students, teachers, parents and schools.",
  // The icons set in Web Studio (app/brand/[name]/route.ts). A school's own logo replaces them (lib/branding.ts).
  icons: { icon: "/brand/favicon", apple: "/brand/icon" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${geistMono.variable} h-full antialiased`}
      // The appearance script sets data-theme / data-cards before hydration.
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: APPEARANCE_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
