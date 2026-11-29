import Link from "next/link";
import { heroPrimary, heroSecondary } from "@/components/kit";

/**
 * not in legacy (2026-11-29): shown where an Individual Basic student reaches a Premium
 * feature (the AI tutor, PDF downloads). The feature stays visible; using it means upgrading.
 */
export function UpgradeCard({ icon, title, body, perks, reason }: { icon: string; title: string; body: string; perks: string[]; reason?: "ai" | "pdf" }) {
  const href = `/app/plan${reason ? `?upgrade=${reason}` : ""}#plans`;
  return (
    <section className="overflow-hidden rounded-2xl bg-card shadow-card ring-1 ring-line">
      <div className="bg-[linear-gradient(120deg,#1A0A0C,#2A0E13_55%,#3D1520)] px-6 py-8 text-white sm:px-10">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">✦ Individual Premium</p>
        <h2 className="mt-2 flex items-center gap-3 text-2xl font-semibold tracking-tight"><span aria-hidden className="text-3xl">{icon}</span>{title}</h2>
        <p className="mt-2 max-w-xl text-sm text-white/80">{body}</p>
      </div>
      <div className="flex flex-wrap items-end justify-between gap-6 px-6 py-6 sm:px-10">
        <ul className="space-y-2 text-sm text-ink-2">
          {perks.map((p) => (
            <li key={p} className="flex items-center gap-2">
              <svg aria-hidden viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="size-4 text-success"><path d="m4.5 10.5 3.5 3.5 7.5-8" /></svg>
              {p}
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-2">
          <Link href={href} className={heroSecondary}>Compare plans</Link>
          <Link href={href} className={heroPrimary}>Upgrade to Premium →</Link>
        </div>
      </div>
    </section>
  );
}
