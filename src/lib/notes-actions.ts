"use server";

import { api } from "./api";
import { failure, forwardForm, type FormState } from "./action-result";

/**
 * not in legacy (2026-12-05): upload or edit a study note (multipart: the optional `file` goes through
 * the API's storage service). `note_id` set → edit (POST /notes/{id}), else upload (POST /notes).
 */
export async function saveNote(_: FormState, form: FormData): Promise<FormState> {
  const id = form.get("note_id");
  try {
    const body = forwardForm(
      form,
      id ? ["title", "description", "subject_id", "chapter_id", "is_published"] : ["class_id", "title", "description", "subject_id", "chapter_id", "is_published"],
      "file",
    );
    await api(id ? `/notes/${encodeURIComponent(String(id))}` : "/notes", { body });
  } catch (e) {
    return failure(e, "Could not save the note.", form);
  }
  return { ok: true, message: id ? "Note updated." : "Note uploaded." };
}
