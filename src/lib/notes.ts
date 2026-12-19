/** not in legacy (2026-12-05): study notes (owner item 18). Client-safe types and helpers shared by every role's Notes page. */

export type Note = {
  id: number;
  public_id: string;
  title: string;
  description: string | null;
  class_id: number;
  class: string;
  subject_id: number | null;
  subject: string | null;
  chapter_id: number | null;
  chapter: string | null;
  file_name: string;
  file_type: string;
  size: number;
  /** Short-lived signed link to the private file. */
  file_url: string;
  is_published: boolean;
  created_by: string | null;
  created_at: string | null;
  updated_at: string | null;
};

/** GET /notes/options: what the upload form may attach a note to. */
export type NoteOptions = {
  id: number;
  label: string;
  subjects: { id: number; name: string; chapters: { id: number; title: string }[] }[];
}[];

/** PDF and images open in the browser; the rest download. */
export const previewable = (n: Pick<Note, "file_type">) => ["pdf", "jpg", "png", "webp"].includes(n.file_type);

export const sizeLabel = (bytes: number) =>
  bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;

export const noteDate = (iso: string | null) =>
  iso ? new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" }).format(new Date(iso)) : "";

export const typeIcon = (t: string) =>
  t === "pdf" ? "📕" : ["doc", "docx"].includes(t) ? "📘" : ["ppt", "pptx"].includes(t) ? "📙" : ["xls", "xlsx"].includes(t) ? "📗" : "🖼️";

/** Accepted types and caps (the API is the authority: documents 50 MB, images 10 MB). */
export const NOTE_ACCEPT = ".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.jpg,.jpeg,.png,.webp";
const EXT = NOTE_ACCEPT.replace(/\./g, "").split(",");
const IMAGE = ["jpg", "jpeg", "png", "webp"];

/** A message when the file's type or size is not allowed, else "". */
export function noteFileProblem(f: File | undefined): string {
  if (!f) return "";
  const ext = f.name.split(".").pop()?.toLowerCase() ?? "";
  if (!EXT.includes(ext)) return `Choose a PDF, Word, PowerPoint, Excel or image (jpg, png, webp) file.`;
  const mb = IMAGE.includes(ext) ? 10 : 50;
  return f.size > mb * 1024 * 1024 ? `"${f.name}" is larger than ${mb} MB.` : "";
}
