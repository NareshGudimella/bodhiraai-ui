import { Suspense } from "react";
import { SegmentClient } from "./segment-client";

/** 2026-11-30: loaded in the browser (not in legacy), see segment-client.tsx. */
export default function QuizzesSegment() {
  return (
    <Suspense>
      <SegmentClient />
    </Suspense>
  );
}
