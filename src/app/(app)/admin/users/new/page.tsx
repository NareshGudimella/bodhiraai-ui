import { redirect } from "next/navigation";
import { SECTIONS, sectionOf } from "@/lib/people";

/** Moved 2026-11-29: each section has its own add form. */
export default async function Page({ searchParams }: PageProps<"/admin/users/new">) {
  const { role } = await searchParams;
  const r = typeof role === "string" ? role : "";
  redirect(`${SECTIONS[sectionOf(r)].path}/new${r === "branch_manager" ? "?role=branch_manager" : ""}`);
}
