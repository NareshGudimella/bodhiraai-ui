import { AiWorkspace } from "../workspace";

/** `/app/ai-tutor/new` opens an empty chat; numeric ids open that conversation. */
export default async function AiSessionPage({ params }: PageProps<"/student/ai/[id]">) {
  const { id } = await params;
  return id === "new" ? <AiWorkspace fresh /> : <AiWorkspace sessionId={id} key={id} />;
}
