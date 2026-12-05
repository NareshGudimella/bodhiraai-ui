"use server";

import { api } from "./api";
import { failure, forwardForm, type FormState } from "./action-result";

/** not in legacy (2026-12-05): Settings → Branding: POST /admin/branding/logo (multipart). The other calls are JSON, from the browser. */
export async function uploadBrandingLogo(_: FormState, form: FormData): Promise<FormState> {
  const body = forwardForm(form, [], "logo");
  if (!body.has("logo")) return { ok: false, message: "Choose an image first.", errors: { logo: ["Choose an image first."] } };
  try {
    await api("/admin/branding/logo", { body });
    return { ok: true, message: "Logo saved." };
  } catch (e) {
    return failure(e, "Could not upload the logo.");
  }
}
