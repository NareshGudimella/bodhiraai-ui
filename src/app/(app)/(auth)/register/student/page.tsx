import type { Metadata } from "next";
import { publicPageMetadata } from "@/lib/page-meta";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { authLink } from "@/components/auth/auth-styles";
import { Icon, type IconName } from "@/components/site/icons";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { homeFor } from "@/lib/roles";
import { ROLE_COOKIE, TOKEN_COOKIE } from "@/lib/session";
import { getPricing } from "@/lib/site-api";
import { signupLoad, type SignupState } from "@/lib/signup-actions";
import { SignupFlow } from "./signup-flow";

export async function generateMetadata(): Promise<Metadata> {
  return publicPageMetadata("/register/student", "Sign up", "Create your Bodhira.ai student account: pick your board and grade and get instant access to the full syllabus. No card needed for the trial.");
}

const TITLE = "Create your student account";

/**
 * not in legacy (2026-12-06): the stepped sign-up (legacy RegisterController::show was one long form). Step 1 lives here, so
 * old links and ?plan= / ?cycle= / ?ref= keep working. A signed-in student whose sign-up isn't finished lands here at
 * their step; anyone else signed in goes to their dashboard.
 */
export default function RegisterStudentPage({ searchParams }: PageProps<"/register/student">) {
  return (
    <Suspense
      fallback={
        <AuthShell eyebrow="Sign up" title={TITLE} wide panel={null} placeholder>
          <div aria-busy="true" className="mt-7 space-y-5">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-12 animate-pulse rounded-xl bg-[rgba(42,14,19,.06)]" />
            ))}
          </div>
        </AuthShell>
      }
    >
      <Body searchParams={searchParams} />
    </Suspense>
  );
}

async function Body({ searchParams }: Pick<PageProps<"/register/student">, "searchParams">) {
  const q = await searchParams;
  const str = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");
  let initial: SignupState | null = null;
  if ((await cookies()).get(TOKEN_COOKIE)?.value) {
    const r = await signupLoad();
    if (r.ok) initial = r.data;
    // A stale cookie (401) shows step 1; a finished account or another role goes home.
    else if (r.status !== 401) redirect(homeFor((await cookies()).get(ROLE_COOKIE)?.value));
  }
  // Direct payment (the PMS switch): no free trial to promise. The wording only, so an API hiccup reads as trial.
  const direct = (await getPricing().catch(() => null))?.signup_mode === "direct";
  return (
    <AuthShell
      eyebrow="Sign up"
      title={TITLE}
      lead={
        <p>
          Already have one?{" "}
          <Link href="/login" className={authLink}>
            Sign in →
          </Link>
        </p>
      }
      wide
      headline={
        direct ? (
          <>
            Join <span className="text-(--auth-gold-bright)">Bodhira.ai</span> today.
          </>
        ) : (
          <>
            Try Bodhira.ai <span className="text-(--auth-gold-bright)">free for 7 days.</span>
          </>
        )
      }
      intro={
        direct
          ? "Pick your board and grade, then choose the plan that suits you."
          : "Pick your board and grade, get instant access to the full syllabus. No card needed for the trial."
      }
      panel={
        <PanelBox label="WHAT YOU GET">
          <Item icon="bookOpen" text="Full chapter library" note="per syllabus" />
          <Item icon="listChecks" text="Tests & progress" note="tracked" />
          <Item icon="sparkles" text="AI doubt solver" note="(Premium)" />
          {direct ? (
            <Item icon="shield" text="Secure payment" note="via Razorpay" />
          ) : (
            <Item icon="shield" text="No card needed" note="for trial" />
          )}
        </PanelBox>
      }
    >
      <SignupFlow initial={initial} planKey={str(q.plan)} cycle={str(q.cycle) === "yearly" ? "yearly" : "monthly"} />
    </AuthShell>
  );
}

function PanelBox({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="max-w-md rounded-2xl border border-white/15 bg-white/[.07] p-4 backdrop-blur-md sm:p-5">
      <p className="text-[11px] font-bold tracking-[.14em] text-(--auth-gold-bright)">{label}</p>
      <div className="mt-2">{children}</div>
    </div>
  );
}

function Row({ small, children }: { small?: boolean; children: ReactNode }) {
  return (
    <p className={`flex justify-between gap-3 border-t border-white/10 py-2.5 first:border-t-0 ${small ? "text-xs" : "text-sm"} text-[#fff4e6]/85`}>
      {children}
    </p>
  );
}

function Item({ icon, text, note }: { icon: IconName; text: string; note: string }) {
  return (
    <Row>
      <span className="flex items-center gap-2.5 font-semibold text-white">
        <Icon name={icon} size={17} className="text-(--auth-gold-bright)" /> {text}
      </span>
      <span className="text-[#fff4e6]/70">{note}</span>
    </Row>
  );
}
