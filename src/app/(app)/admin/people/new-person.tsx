import { Panel, Trail } from "@/components/kit";
import { adminApi } from "@/lib/admin-api";
import { SECTIONS, type Section } from "@/lib/people";
import { getCurrentUser } from "@/lib/dal";
import { SeatPanel, UserForm } from "./user-form";

/** Add form inside a section; the role starts as the section's (`?role=` picks one of its roles). */
export async function NewPerson({ section, role: wanted }: { section: Section; role?: string }) {
  const sec = SECTIONS[section];
  const role = wanted && sec.roles.includes(wanted) ? wanted : sec.roles[0];
  const label = role === "branch_manager" ? "branch manager" : role === "admin" ? "institution admin" : sec.one;
  const me = await getCurrentUser();
  const [seats, branches] = await Promise.all([adminApi.seats(), adminApi.branchOptions(me.role)]);
  return (
    <div className="space-y-6">
      <Trail items={[{ href: sec.path, label: sec.title }, { label: `Add ${label}` }]} />
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-3">People</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink sm:text-[28px]">Add {label}</h1>
        <p className="mt-1 text-sm text-ink-2">{section === "admins" ? "A branch manager runs one branch: its teachers, students and classes. Institution admins are added by the Bodhira team." : `Create a ${label} account. They can sign in with the email, phone or username and the password you set.`}</p>
      </header>
      <div className="grid gap-6 [&>*]:min-w-0 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <Panel title="Account details" subtitle="Role, contact details, profile and sign-in.">
          <UserForm userId={null} initial={{ role }} branches={branches} allowed={sec.roles} />
        </Panel>
        {seats && (
          <Panel title="Seat usage" subtitle="Your plan's teacher and student seats" className="h-fit xl:sticky xl:top-20">
            <SeatPanel seats={seats} />
          </Panel>
        )}
      </div>
    </div>
  );
}
