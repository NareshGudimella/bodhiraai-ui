"use server";

import { refresh } from "next/cache";
import { api, ApiError } from "./api";
import { failure, forwardForm, type FormState } from "./action-result";

/** Account settings (every role): POST /me/profile (multipart) and /me/password. */

export async function updateProfile(
  _: FormState,
  form: FormData,
): Promise<FormState> {
  try {
    await api("/me/profile", {
      body: forwardForm(form, ["name", "phone", "dob", "gender"], "avatar"),
    });
    refresh();
    return { ok: true, message: "Profile updated successfully." };
  } catch (e) {
    return failure(e, "Could not update your profile.", form);
  }
}

export async function changePassword(
  _: FormState,
  form: FormData,
): Promise<FormState> {
  try {
    // JSON endpoint (no file), so send a plain object, not multipart.
    const field = (k: string) =>
      typeof form.get(k) === "string" ? (form.get(k) as string) : null;
    await api("/me/password", {
      body: {
        current_password: field("current_password"),
        password: field("password"),
        password_confirmation: field("password_confirmation"),
      },
    });
    return { ok: true, message: "Password changed successfully." };
  } catch (e) {
    // Never echo passwords back into the form.
    const state = failure(e, "Could not change your password.");
    return state && { ...state, values: undefined };
  }
}

/** not in legacy (2026-11-29): Settings → Sessions (read and changed in the browser, 2026-11-30). */
export type Session = {
  id: number;
  device: string;
  current: boolean;
  last_used_at: string | null;
  created_at: string | null;
  expires_at: string | null;
};
/**
 * not in legacy (2026-11-29): the display choices kept on the account (PATCH /me/preferences),
 * so they follow the user to other browsers. Best effort: the browser copy already changed,
 * and the API refuses it (403) while someone views as the user.
 */
export async function savePreferences(prefs: {
  theme?: "light" | "classic" | "dark";
  cards?: "plain" | "colorful";
}) {
  try {
    await api("/me/preferences", { method: "PATCH", body: prefs });
  } catch {
    // Kept in this browser only until the next change.
  }
}

/**
 * not in legacy (2026-12-06): optional email / phone verification (WhatsApp for phone).
 * The dev-only `data.code` the API returns is dropped here and never reaches the browser.
 */
export type SendCodeResult = {
  ok: boolean;
  message?: string;
  sent_to?: string;
  /** whatsapp_unavailable: no input is shown. */
  unavailable?: boolean;
  /** Set when the API says the channel is already verified. */
  verified?: boolean;
  retry_after?: number;
};

export async function sendContactCode(
  channel: "email" | "phone",
): Promise<SendCodeResult> {
  try {
    const r = await api<{ sent_to: string }>(`/me/verify/${channel}/send`, {
      method: "POST",
    });
    return { ok: true, sent_to: r.sent_to };
  } catch (e) {
    if (e instanceof ApiError)
      return {
        ok: false,
        message: e.errors?.[channel]?.[0] ?? e.message,
        unavailable: e.code === "whatsapp_unavailable",
        verified: e.code === "already_verified",
      };
    return { ok: false, message: "Could not send the code. Try again." };
  }
}

export async function confirmContactCode(
  channel: "email" | "phone",
  _: FormState,
  form: FormData,
): Promise<FormState> {
  try {
    const code = form.get("code");
    await api(`/me/verify/${channel}`, {
      body: { code: typeof code === "string" ? code : "" },
    });
    return {
      ok: true,
      message: channel === "email" ? "Email verified." : "Phone number verified.",
    };
  } catch (e) {
    return failure(e, "Could not verify the code.", form);
  }
}
