import type { Metadata } from "next";
import { connection } from "next/server";
import { GetApp } from "@/components/site/get-app";
import { siteMetadata } from "@/lib/site";

/** Renders per request and may block, like the site layout (see its note). */
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  return siteMetadata("/get-app", "Get the app · Bodhira.ai", { description: "Install the Bodhira app on Android or iPhone." });
}

/** not in legacy (2026-12-05): the app install link; phones are sent to their store by proxy.ts. */
export default async function GetAppPage() {
  await connection();
  return <GetApp slug={null} />;
}
