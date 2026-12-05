import type { Metadata } from "next";
import { connection } from "next/server";
import { GetApp } from "@/components/site/get-app";
import { siteMetadata } from "@/lib/site";

/** Renders per request and may block, like the site layout (see its note). */
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  return siteMetadata("/get-app", "Get the app · Bodhira.ai", { description: "Install the app on Android or iPhone.", canonical: "/get-app" });
}

/** not in legacy (2026-12-05): the app install link for one school (/get-app/<slug>); an unknown school shows the plain page. */
export default async function SchoolGetAppPage({ params }: PageProps<"/get-app/[school]">) {
  await connection();
  return <GetApp slug={(await params).school} />;
}
