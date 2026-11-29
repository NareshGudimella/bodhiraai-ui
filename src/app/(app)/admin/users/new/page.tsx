import type { Metadata } from "next";
import { Panel, Trail } from "@/components/kit";
import { adminApi } from "@/lib/admin-api";
import { getCurrentUser } from "@/lib/dal";
import { SeatPanel, UserForm } from "../user-form";

export const metadata: Metadata = { title: "Add user" };

export default async function NewUserPage() {
  const me = await getCurrentUser();
  const [seats, branches] = await Promise.all([adminApi.seats(), adminApi.branchOptions(me.role)]);
  return (
    <div className="space-y-6">
      <Trail items={[{ href: "/users", label: "Users" }, { label: "Add user" }]} />
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-3">People</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink sm:text-[28px]">Add user</h1>
        <p className="mt-1 text-sm text-ink-2">Create a student, teacher or parent account. They can sign in with the email, phone or username and the password you set.</p>
      </header>
      <div className="grid gap-6 [&>*]:min-w-0 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <Panel title="Account details" subtitle="Role, contact details, profile and sign-in.">
          <UserForm userId={null} initial={{ role: "student" }} branches={branches} />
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
