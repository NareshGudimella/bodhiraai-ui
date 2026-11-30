import { Suspense } from "react";
import { AiWorkspace } from "../workspace";

/** `/app/ai-tutor/new` opens an empty chat; other ids open that conversation (read in the browser: workspace.tsx). */
export default function AiSessionPage() {
  return (
    <Suspense>
      <AiWorkspace />
    </Suspense>
  );
}
