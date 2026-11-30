import type { Metadata } from "next";
import { Suspense } from "react";
import { CurriculumView } from "./curriculum-view";

export const metadata: Metadata = { title: "Curriculum" };

/** 2026-11-30: loaded in the browser (not in legacy), see curriculum-view.tsx. Admin only: proxy.ts (ROLE_AREAS). */
export default function AdminSyllabiPage() {
  return (
    <Suspense>
      <CurriculumView />
    </Suspense>
  );
}
