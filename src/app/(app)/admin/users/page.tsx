import { redirect } from "next/navigation";
import { SECTIONS, sectionOf } from "@/lib/people";

/** Moved 2026-11-29: one section per kind of account. Old links keep their filters. */
export default async function Page({ searchParams }: PageProps<"/admin/users">) {
  const sp = await searchParams;
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) if (typeof v === "string" && k !== "role") p.set(k, v);
  const role = typeof sp.role === "string" ? sp.role : "";
  if (role === "branch_manager") p.set("role", role);
  redirect(`${SECTIONS[sectionOf(role)].path}${p.size ? `?${p}` : ""}`);
}
