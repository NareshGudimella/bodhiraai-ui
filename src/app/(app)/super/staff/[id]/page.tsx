import { PageHero, Trail } from "@/components/kit";
import { canonical } from "@/lib/canonical";
import { requireRole } from "@/lib/dal";
import { mjY } from "@/lib/money";
import { SUPER_ONLY } from "@/lib/roles";
import { superApi } from "@/lib/super-api";
import { cap } from "../../institutions/list-parts";
import { ReadOnlyPanel } from "../../institutions/read-only-panel";
import { StaffForm } from "../staff-form";

export default async function EditStaffPage({ params }: PageProps<"/super/staff/[id]">) {
  await requireRole(...SUPER_ONLY);
  const { id } = await params;
  const u = await superApi.staffMember(id);
  canonical(id, u.public_id, "/app/staff");
  const muted = (s: string) => <span className="text-ink-3">{s}</span>;
  return (
    <div className="space-y-6">
      <Trail items={[{ href: "/app/staff", label: "Staff" }, { label: u.name }]} />
      <PageHero
        eyebrow="Staff account"
        title={u.name}
        icon={u.name.slice(0, 1).toUpperCase()}
        chips={[{ label: u.role_label, tone: "brand" }, { label: cap(u.status), tone: u.status === "active" ? "success" : "warning" }]}
        details={[
          ["Email", u.email],
          ["Phone", u.phone ?? "—"],
          ["Last sign-in", u.last_login_at ? mjY(u.last_login_at) : "Never"],
          ["Added", u.created_at ? mjY(u.created_at) : "—"],
        ]}
      />
      <ReadOnlyPanel
        className="max-w-3xl"
        title="Account"
        subtitle="Name, role, sign-in email, phone and password."
        rows={[
          ["Full name", u.name],
          ["Role", u.role_label],
          ["Email", u.email],
          ["Phone", u.phone ?? muted("Not set")],
          ["Password", muted("Hidden · set a new one with Edit")],
          ["Status", cap(u.status)],
        ]}
      >
        <StaffForm staff={u} />
      </ReadOnlyPanel>
    </div>
  );
}
