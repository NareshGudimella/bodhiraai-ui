"use server";

import { redirect } from "next/navigation";
import { api } from "./api";
import { getCurrentUser } from "./dal";
import { idSeg, seg } from "@/lib/api-path";

/** Chat and notification Server Actions (shared by teachers and parents). */

/** Open (or create) a conversation from the contacts list, then go to it. */
export async function startChat(
  start: "with-teacher" | "with-parent",
  studentId: number,
) {
  await getCurrentUser(); // signed in (redirects to /login otherwise)
  const { id, public_id } = await api<{ id: number; public_id?: string }>(
    `/chat/${seg(start)}/${idSeg(studentId)}`,
    { method: "POST" },
  );
  redirect(`/app/messages/${public_id ?? id}`);
}
