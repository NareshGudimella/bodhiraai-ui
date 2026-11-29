import { EmptyState, PageHero, Panel, Trail, heroPrimary } from "@/components/kit";
import { ModalButton } from "@/components/kit-dialog";
import { unlinkUser } from "@/lib/admin-actions";
import { adminApi } from "@/lib/admin-api";
import { idSeg } from "@/lib/api-path";
import { requireRole } from "@/lib/dal";
import { STAFF_ALL } from "@/lib/roles";
import { LinkForm } from "../../../admin/users/[id]/link-form";
import { Initials, cap, plural } from "../../institutions/list-parts";

/** not in legacy: an individual student's parents. Staff link them through the same endpoints as an institution admin (Direct only). */
export default async function DirectStudentPage({ params, searchParams }: PageProps<"/super/direct-students/[id]">) {
  await requireRole(...STAFF_ALL);
  const { id } = await params;
  // Sales and accounts may not read /admin/users/:id, only the links; the list passes the name along (display only).
  const name = (await searchParams).name;
  const { links, linkable } = await adminApi.links(idSeg(id));
  const u = { id: Number(id), name: typeof name === "string" && name ? name : "Student" };
  const link = (cls: string) => (
    <ModalButton label="+ Link parent" title="Link a parent" description={`Choose a parent to link to ${u.name}.`} className={cls}>
      <LinkForm userId={u.id} otherKey="parent_id" options={linkable} />
    </ModalButton>
  );
  return (
    <div className="space-y-6">
      <Trail items={[{ href: "/individual-students", label: "Individual students" }, { label: u.name }]} />
      <PageHero
        eyebrow="Individual student"
        title={u.name}
        icon={u.name.slice(0, 1).toUpperCase()}
        chips={[{ label: "Bodhira Direct", tone: "brand" }]}
        actions={linkable.length > 0 && link(heroPrimary)}
        stats={[
          { label: "Parents linked", value: links.length, hint: links.length ? undefined : "none yet" },
          { label: "Can be linked", value: linkable.length, hint: "parents without an institution" },
        ]}
      />
      <Panel flush className="max-w-3xl" title="Parents" subtitle={links.length ? `${plural(links.length, "parent")} linked` : "Parents linked to this student."}>
        {links.length ? (
          <ul className="divide-y divide-line">
            {links.map((l) => (
              <li key={l.id} className="flex items-center gap-3 px-5 py-3.5">
                <Initials name={l.name} className="size-9 text-xs" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-ink">{l.name}</p>
                  <p className="text-xs text-ink-3">{[l.pivot.relation && cap(l.pivot.relation), cap(l.role)].filter(Boolean).join(" · ")}</p>
                </div>
                <form action={unlinkUser.bind(null, u.id, l.id)}>
                  <button className="rounded-md px-2 py-1 text-xs font-medium text-ink-2 ring-1 ring-inset ring-line transition hover:bg-danger-light hover:text-danger">Unlink</button>
                </form>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            icon="👪"
            title={<span className="text-warning">No parents linked yet</span>}
            hint={linkable.length ? "Link a parent to this student." : "No parent is available to link. A parent with no institution, or already in Bodhira Direct, can be linked."}
            action={linkable.length > 0 && link(heroPrimary)}
          />
        )}
        {links.length > 0 && !linkable.length && (
          <p className="border-t border-line px-5 py-3 text-xs text-ink-3">No parent is available to link. A parent with no institution, or already in Bodhira Direct, can be linked.</p>
        )}
      </Panel>
    </div>
  );
}
