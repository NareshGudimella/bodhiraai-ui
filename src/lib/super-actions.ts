"use server";

import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { api, apiEnvelope } from "./api";
import { failure, forwardForm, type FormState } from "./action-result";
import { idSeg } from "@/lib/api-path";
import { setFlash } from "./flash";
import { PROVIDERS, type ProviderKey } from "./integrations-spec";
import { seg } from "./api-path";
import { syllabusPath } from "./boards";
import type { SignupModeView, Syllabus } from "./super-api";

const SCHOOL_FIELDS = [
  "name",
  "email",
  "phone",
  "city",
  "state",
  "country",
  "plan",
  "plan_expires_at",
  "max_teachers",
  "max_students",
  "ai_daily_token_limit",
  "max_branches",
];

const pick = (form: FormData, fields: string[]) =>
  Object.fromEntries(
    fields.map((f) => [
      f,
      typeof form.get(f) === "string" ? form.get(f) : null,
    ]),
  );

/**
 * The legacy web school form (multipart): text fields, the ticked syllabi and
 * the logo when one was chosen. As in legacy, with no box ticked nothing is
 * sent, so an edit keeps the school's current syllabi.
 */
function schoolForm(form: FormData, extra: string[] = []) {
  const out = forwardForm(form, [...SCHOOL_FIELDS, ...extra], "logo");
  for (const id of form.getAll("syllabi[]"))
    if (typeof id === "string") out.append("syllabi[]", id);
  return out;
}

export async function createSchool(
  _: FormState,
  form: FormData,
): Promise<FormState> {
  let ref: string | number;
  let id: number;
  try {
    const body = schoolForm(form, ["code"]);
    // Not in legacy (2026-12-19): created unpaid either way; "Paid" records the payment below, which opens
    // it. If that fails the institution stays closed rather than open without a payment.
    if (form.get("payment")) body.set("payment_due", "1");
    const r = await api<{ id: number; slug?: string }>("/super/schools/web", {
      body,
    });
    ref = r.slug ?? r.id;
    id = r.id;
  } catch (e) {
    // The admin password is never sent back to the browser.
    const state = failure(e, "Could not create the school.", form);
    return (
      state && { ...state, values: { ...state.values, admin_password: "" } }
    );
  }
  const notes = ["Institution created."];
  // Not in legacy (2026-11-29): the create flow's "Admin login" step creates the Institution Admin right after.
  // The institution already exists then, so a failed login is reported on its page, not as a failed create.
  const email = form.get("admin_email");
  if (typeof email === "string" && email.trim()) {
    const admin: Record<string, string> = {};
    for (const k of ["name", "email", "phone", "password"]) {
      const v = form.get(`admin_${k}`);
      if (typeof v === "string" && v.trim())
        admin[k] = k === "password" ? v : v.trim();
    }
    try {
      await api(`/super/schools/${idSeg(id)}/admins`, { body: admin });
      notes.push("The admin login was created and emailed.");
    } catch (e) {
      const why = e instanceof Error ? e.message : "unknown error";
      notes.push(
        `The admin login was not created: ${why} Add the admin under Institution Admins.`,
      );
    }
  }
  // After the admin, so the invoice reaches them too.
  if (form.get("payment") === "paid") {
    try {
      await api(`/super/billing/schools/${idSeg(id)}/grant`, {
        body: {
          plan: form.get("plan"),
          days: form.get("paid_days"),
          amount_paise: Math.round(Number(form.get("paid_amount")) * 100),
          note: form.get("paid_note") || null,
        },
      });
      notes.push("The payment was recorded and the plan is active.");
    } catch (e) {
      const why = e instanceof Error ? e.message : "unknown error";
      notes.push(
        `The payment was not recorded: ${why} The institution stays closed until you use Mark as paid.`,
      );
    }
  } else if (form.get("payment") === "unpaid")
    notes.push("Not paid yet: only Billing opens for it until the plan is paid.");
  await setFlash(notes.join(" "));
  redirect(`/app/institutions/${ref}`);
}

export async function updateSchool(
  id: number,
  _: FormState,
  form: FormData,
): Promise<FormState> {
  try {
    await api(`/super/schools/${idSeg(id)}/web`, {
      method: "POST",
      body: schoolForm(form),
    });
    refresh();
    return { ok: true, message: "School updated." };
  } catch (e) {
    return failure(e, "Could not update the school.", form);
  }
}

// not in legacy: Institution Admin accounts (legacy only made them in seeders).
const ADMIN_FIELDS = ["name", "email", "phone", "password"];

/** Only the fields the form has: the reset form leaves the phone alone. */
const present = (form: FormData) =>
  pick(
    form,
    ADMIN_FIELDS.filter((f) => form.has(f)),
  );

/** Never send a typed password back to the form. */
const withoutAdminPassword = (state: FormState) =>
  state && { ...state, values: { ...state.values, password: "" } };

export async function createSchoolAdmin(
  schoolId: number,
  _: FormState,
  form: FormData,
): Promise<FormState> {
  try {
    await api(`/super/schools/${idSeg(schoolId)}/admins`, {
      body: present(form),
    });
  } catch (e) {
    return withoutAdminPassword(
      failure(e, "Could not create the Institution Admin.", form),
    );
  }
  refresh();
  return { ok: true, message: "Institution Admin created." };
}

/** Edit and password reset: a blank password keeps the current one. */
export async function updateSchoolAdmin(
  schoolId: number,
  userId: number,
  _: FormState,
  form: FormData,
): Promise<FormState> {
  try {
    await api(`/super/schools/${idSeg(schoolId)}/admins/${idSeg(userId)}`, {
      method: "PATCH",
      body: present(form),
    });
  } catch (e) {
    return withoutAdminPassword(
      failure(e, "Could not update the Institution Admin.", form),
    );
  }
  refresh();
  return {
    ok: true,
    message: form.get("password")
      ? "Password reset. The admin was signed out everywhere."
      : "Institution Admin updated.",
  };
}

const SYLLABUS_FIELDS = [
  "board",
  "grade",
  "academic_year",
  "term",
  "name",
  "description",
  "sort_order",
  "is_active",
];
const BOARD_FIELDS = [
  "code",
  "name",
  "type",
  "state",
  "sort_order",
  "is_active",
];

export async function saveSyllabus(
  id: number | null,
  _: FormState,
  form: FormData,
): Promise<FormState> {
  let saved: { id: number; slug?: string };
  try {
    saved = id
      ? await api<{ id: number; slug?: string }>(
          `/super/syllabi/${idSeg(id)}`,
          { method: "PATCH", body: pick(form, SYLLABUS_FIELDS) },
        )
      : await api<{ id: number; slug?: string }>("/super/syllabi", {
          body: pick(form, SYLLABUS_FIELDS),
        });
  } catch (e) {
    return failure(e, "Could not save the syllabus.", form);
  }
  // The save answers only id + slug; the web URL needs the stored board, class, year and term.
  const s = await api<{ syllabus: Syllabus }>(
    `/super/syllabi/${idSeg(saved.id)}`,
  ).catch(() => null);
  redirect(
    s ? syllabusPath(s.syllabus) : `/app/curriculum/${saved.slug ?? saved.id}`,
  );
}

/** not in legacy: add or edit a board (the code is fixed once created). */
export async function saveBoard(
  id: number | null,
  _: FormState,
  form: FormData,
): Promise<FormState> {
  try {
    if (id)
      await api(`/super/boards/${idSeg(id)}`, {
        method: "PATCH",
        body: pick(form, BOARD_FIELDS.slice(1)),
      });
    else await api("/super/boards", { body: pick(form, BOARD_FIELDS) });
  } catch (e) {
    return failure(e, "Could not save the board.", form);
  }
  redirect("/app/curriculum");
}

export async function deleteSyllabus(id: number) {
  await api(`/super/syllabi/${idSeg(id)}`, { method: "DELETE" });
  redirect("/app/curriculum");
}

async function mutate(
  path: string,
  method: string,
  body?: object,
  form?: FormData,
): Promise<FormState> {
  try {
    const r = await apiEnvelope(path, { method, body });
    refresh();
    return { ok: true, message: r.message ?? "Saved." };
  } catch (e) {
    return failure(e, undefined, form);
  }
}

export async function addSyllabusSubject(
  syllabusId: number,
  _: FormState,
  form: FormData,
) {
  return mutate(
    `/super/syllabi/${idSeg(syllabusId)}/subjects`,
    "POST",
    pick(form, ["name", "icon", "color", "description"]),
    form,
  );
}

export async function deleteSyllabusSubject(
  syllabusId: number,
  subjectId: number,
) {
  await mutate(
    `/super/syllabi/${idSeg(syllabusId)}/subjects/${idSeg(subjectId)}`,
    "DELETE",
  );
}

export async function addSyllabusChapter(
  syllabusId: number,
  subjectId: number,
  _: FormState,
  form: FormData,
) {
  return mutate(
    `/super/syllabi/${idSeg(syllabusId)}/subjects/${idSeg(subjectId)}/chapters`,
    "POST",
    pick(form, ["title", "description"]),
    form,
  );
}

const PLAN_FIELDS = [
  "key",
  "audience",
  "name",
  "tagline",
  "description",
  "features",
  "monthly_price",
  "yearly_price",
  "trial_days",
  "is_featured",
  "is_active",
  "sort_order",
  "max_teachers",
  "max_students",
  "max_branches",
];

export async function savePlan(
  id: number | null,
  _: FormState,
  form: FormData,
): Promise<FormState> {
  try {
    if (id)
      await api(`/super/plans/${idSeg(id)}`, {
        method: "PATCH",
        body: pick(form, PLAN_FIELDS),
      });
    else await api("/super/plans", { body: pick(form, PLAN_FIELDS) });
  } catch (e) {
    return failure(e, "Could not save the plan.", form);
  }
  updateTag("pricing");
  redirect("/app/plans");
}

export async function togglePlan(id: number) {
  await mutate(`/super/plans/${idSeg(id)}/toggle`, "POST");
  updateTag("pricing");
}

export async function deletePlan(id: number) {
  await mutate(`/super/plans/${idSeg(id)}`, "DELETE");
  updateTag("pricing");
}

export async function sendTestMail(
  _: FormState,
  form: FormData,
): Promise<FormState> {
  try {
    const r = await api<{ sent: boolean; error?: string }>(
      "/super/mail-settings/test",
      {
        body: pick(form, ["to"]),
      },
    );
    const to = String(form.get("to") ?? "");
    return r.sent
      ? { ok: true, message: `Test email sent to ${to}.`, values: { to } }
      : {
          ok: false,
          message: `The test email failed: ${r.error ?? "unknown error"}`,
          values: { to },
        };
  } catch (e) {
    return failure(e, "Could not send the test email.", form);
  }
}

// not in legacy: provider credentials (/super/integrations/:provider).
function providerOf(p: string): ProviderKey {
  if (!(PROVIDERS as readonly string[]).includes(p))
    throw new Error("Unknown provider");
  return p as ProviderKey;
}

export async function testIntegration(
  provider: string,
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const key = providerOf(provider);
  try {
    const r = await api<{ ok: boolean; message: string }>(
      `/super/integrations/${seg(key)}/test`,
      {
        method: "POST",
        body: key === "sms" || key === "whatsapp" ? pick(form, ["phone"]) : {},
      },
    );
    return {
      ok: r.ok,
      message: r.message,
      values: { phone: String(form.get("phone") ?? "") },
    };
  } catch (e) {
    return failure(e, "The test could not run.", form);
  }
}

// not in legacy: platform staff accounts (/super/staff), super admin only.
const STAFF_FIELDS = ["name", "email", "phone", "role", "password"];

export async function saveStaff(
  id: number | null,
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const body = pick(
    form,
    STAFF_FIELDS.filter((f) => form.has(f)),
  );
  try {
    await api(id ? `/super/staff/${idSeg(id)}` : "/super/staff", {
      method: id ? "PATCH" : "POST",
      body,
    });
  } catch (e) {
    const s = failure(e, "Could not save the staff account.", form);
    return s && { ...s, values: { ...s.values, password: "" } };
  }
  await setFlash(id ? "Staff account updated." : "Staff account created.");
  redirect("/app/staff");
}

// not in legacy: individual students (Bodhira Direct), added by staff with the self sign-up trial.
export async function createDirectStudent(
  _: FormState,
  form: FormData,
): Promise<FormState> {
  try {
    await api("/super/direct-students", {
      body: pick(form, [
        "name",
        "email",
        "phone",
        "username",
        "gender",
        "grade",
        "dob",
        "password",
        "plan_key",
        "syllabus_id",
      ]),
    });
  } catch (e) {
    const s = failure(e, "Could not add the student.", form);
    return s && { ...s, values: { ...s.values, password: "" } };
  }
  await setFlash("Student added with a trial subscription.");
  redirect("/app/individual-students");
}

/**
 * not in legacy (2026-12-03): the PMS switch between a free trial and direct
 * payment at sign-up. Saved with the session's token (the API allows super
 * admins only), then the cached pricing pages are refreshed.
 */
export async function setSignupMode(
  mode: "trial" | "direct",
): Promise<{ ok: true; message: string; view: SignupModeView } | { ok: false; message: string }> {
  try {
    const r = await apiEnvelope<SignupModeView>("/super/signup-mode", {
      method: "PUT",
      body: { mode },
    });
    updateTag("pricing");
    return { ok: true, message: r.message ?? "Saved.", view: r.data };
  } catch (e) {
    return { ok: false, message: failure(e, "Could not change the sign-up mode.")?.message ?? "Could not change the sign-up mode." };
  }
}
