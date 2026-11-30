import type { Metadata } from "next";
import { Suspense } from "react";
import { MyClassClient } from "./class-client";

export const metadata: Metadata = { title: "My class" };

/** 2026-11-30: loads in the browser from the API (class-client.tsx). */
export default function Page() {
  return (
    <Suspense>
      <MyClassClient />
    </Suspense>
  );
}
