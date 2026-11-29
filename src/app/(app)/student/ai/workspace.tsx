import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { EmptyState, heroPrimary } from "@/components/kit";
import { ApiError } from "@/lib/api";
import { canonical } from "@/lib/canonical";
import { UpgradeCard } from "../upgrade-card";
import { studentApi } from "@/lib/student-api";
import { Chat } from "./chat";
import { RetryButton } from "./retry-button";
import { plural } from "../parts";

/** Carbon diffForHumans, short: "5 minutes ago". */
function ago(iso: string): string {
  const sec = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  const units: [number, string][] = [[31_536_000, "year"], [2_592_000, "month"], [604_800, "week"], [86_400, "day"], [3600, "hour"], [60, "minute"]];
  for (const [size, name] of units) {
    if (sec >= size) {
      const n = Math.floor(sec / size);
      return `${n} ${name}${n === 1 ? "" : "s"} ago`;
    }
  }
  return "just now";
}

/**
 * AI tutor page: conversation list + the selected conversation (the most recent
 * one when none is chosen, like the legacy /student/ai page).
 */
async function read(sessionId: string | undefined, fresh: boolean) {
  const [sessions, tokens] = await Promise.all([studentApi.aiSessions(), studentApi.aiTokens()]);
  const currentId = fresh ? undefined : (sessionId ?? (sessions[0] ? String(sessions[0].id) : undefined));
  const current = currentId ? await studentApi.aiSession(currentId) : null;
  return { sessions, tokens, current };
}

/**
 * API failures stay on the page with a retry instead of the error page: 429
 * (rate limit) and 5xx or an unreachable API. A 402 has already redirected to
 * /paywall and a 404/403 shown not-found (lib/load.ts); unstable_rethrow lets
 * those, and Next's own signals, through. not in legacy
 */
export async function AiWorkspace({ sessionId, fresh = false }: { sessionId?: string; fresh?: boolean }) {
  // not in legacy (2026-11-29): Individual Basic sees the tutor and an upgrade offer instead.
  const features = await studentApi.features().catch(() => null);
  if (features && !features.ai_tutor)
    return (
      <>
        <Header locked />
        <UpgradeCard reason="ai" icon="🤖" title="Ask the AI tutor anything" body="Get step-by-step help with any lesson, any time. The AI tutor is part of Individual Premium." perks={["Unlimited questions to the AI tutor", "Downloadable PDFs and your report card", "Priority support"]} />
      </>
    );
  let data: Awaited<ReturnType<typeof read>>;
  try {
    data = await read(sessionId, fresh);
  } catch (e) {
    unstable_rethrow(e);
    const status = e instanceof ApiError ? e.status : 0;
    return (
      <>
        <Header />
        <div role="alert" className="rounded-2xl bg-card shadow-card ring-1 ring-line">
          <EmptyState
            icon="🤖"
            title={status === 429 ? "Too many requests" : "The AI tutor is unavailable right now"}
            hint={status === 429 ? "Please wait a moment and try again." : "Please try again in a moment."}
            action={<RetryButton />}
          />
        </div>
      </>
    );
  }
  const { sessions, tokens, current } = data;
  if (sessionId && current) canonical(sessionId, current.session.public_id, "/app/ai-tutor");

  return (
    <>
      <Header />
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
        <nav aria-label="Conversations" className="lg:sticky lg:top-4 lg:w-72 lg:shrink-0 lg:overflow-hidden lg:rounded-2xl lg:bg-card lg:shadow-card lg:ring-1 lg:ring-line">
          <p className="hidden border-b border-line px-4 py-3 text-xs font-semibold uppercase tracking-wide text-ink-3 lg:block">
            {sessions.length ? plural(sessions.length, "conversation") : "No conversations yet"}
          </p>
          <ul className="flex gap-2 overflow-x-auto pb-1 lg:max-h-[65vh] lg:flex-col lg:gap-0.5 lg:overflow-y-auto lg:p-2">
            {sessions.map((s) => (
              <li key={s.id} className="shrink-0">
                <Link
                  href={`/app/ai-tutor/${s.public_id ?? s.id}`}
                  aria-current={current?.session.id === s.id ? "page" : undefined}
                  className="block max-w-56 truncate rounded-xl bg-card px-3 py-2 text-sm text-ink-2 ring-1 ring-line transition hover:bg-primary-light/60 aria-[current=page]:bg-primary-light aria-[current=page]:font-semibold aria-[current=page]:text-ink lg:max-w-none lg:bg-transparent lg:ring-0 lg:aria-[current=page]:ring-1"
                >
                  <span className="block truncate">💬 {s.title || "New conversation"}</span>
                  <span className="block text-xs font-normal text-ink-3">
                    {plural(s.messages_count, "message")}
                    {(s.last_message_at ?? s.updated_at) && ` · ${ago(s.last_message_at ?? s.updated_at!)}`}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <Chat
          key={current?.session.id ?? "new"}
          sessionId={current?.session.public_id ?? current?.session.id ?? null}
          initialMessages={current?.messages ?? []}
          initialTokens={tokens}
        />
      </div>
    </>
  );
}

function Header({ locked = false }: { locked?: boolean }) {
  return (
    <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="flex min-w-0 items-center gap-4">
        <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary-light text-2xl ring-1 ring-line">🤖</span>
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-[28px]">AI Tutor</h1>
          <p className="text-sm text-ink-2">Ask questions and get step-by-step help.</p>
        </div>
      </div>
      {!locked && (
        <Link href="/app/ai-tutor/new" className={heroPrimary}>
          + New chat
        </Link>
      )}
    </header>
  );
}
