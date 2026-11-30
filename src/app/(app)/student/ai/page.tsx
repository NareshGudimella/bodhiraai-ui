import type { Metadata } from "next";
import { Suspense } from "react";
import { AiWorkspace } from "./workspace";

export const metadata: Metadata = { title: "AI Tutor" };

export default function AiPage() {
  return (
    <Suspense>
      <AiWorkspace />
    </Suspense>
  );
}
