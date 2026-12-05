import { StatusPill } from "@/components/kit";
import { noteDate, previewable, sizeLabel, typeIcon, type Note } from "@/lib/notes";

/** One note: type tile, title, where it belongs, and the open / download link (the signed link). `actions`: staff buttons. */
export function NoteRow({ note, showClass = false, actions }: { note: Note; showClass?: boolean; actions?: React.ReactNode }) {
  const where = [showClass ? note.class : null, note.subject, note.chapter].filter(Boolean).join(" · ");
  return (
    <li className="flex flex-wrap items-start gap-4 px-5 py-4">
      <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-light text-lg ring-1 ring-line">
        {typeIcon(note.file_type)}
      </span>
      <div className="min-w-0 flex-1 basis-56">
        <p className="break-words font-medium text-ink">{note.title}</p>
        {where && <p className="mt-0.5 text-xs text-ink-3">{where}</p>}
        {note.description && <p className="mt-1 line-clamp-3 whitespace-pre-line text-[13px] text-ink-2">{note.description}</p>}
        <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-3">
          <span className="uppercase">{note.file_type}</span>
          <span>{sizeLabel(note.size)}</span>
          <span>{noteDate(note.created_at)}</span>
          {note.created_by && <span>by {note.created_by}</span>}
          {actions && (note.is_published ? <StatusPill tone="success">Published</StatusPill> : <StatusPill tone="warning">Draft</StatusPill>)}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {/* The signed link opens a PDF or image in a new tab; other files download. */}
        <a
          href={note.file_url}
          target="_blank"
          rel="noreferrer"
          className="rounded-lg bg-card px-3 py-1.5 text-sm font-medium text-ink ring-1 ring-line transition hover:bg-primary-light"
        >
          {previewable(note) ? "Open" : "Download"}
          <span className="sr-only"> {note.title}</span>
        </a>
        {actions}
      </div>
    </li>
  );
}
