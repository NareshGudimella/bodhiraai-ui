import type { Metadata } from "next";
import { PageHero, Segmented } from "@/components/kit";
import { cmsApi } from "@/lib/cms-api";
import { mediaUrl } from "@/lib/media";
import { SettingsPanel } from "./settings-panel";
import { requireRole } from "@/lib/dal";
import { WEBSITE } from "@/lib/roles";

export const metadata: Metadata = { title: "Global Settings" };

/** Legacy `cms.settings`: one tab per settings group. */
export default async function CmsSettingsPage({ searchParams }: PageProps<"/cms/settings">) {
  await requireRole(...WEBSITE, "accounts");
  const tab = (await searchParams).tab;
  const { schema, values } = await cmsApi.settings();
  // Each role sees only its own groups (seo: SEO; accounts: company and billing), so "general" may be absent.
  const active = typeof tab === "string" && schema[tab] ? tab : schema.general ? "general" : Object.keys(schema)[0];
  const group = schema[active];
  const current = Object.fromEntries(group.fields.map((f) => [f.key, values[`${active}.${f.key}`] ?? null]));
  const previews = Object.fromEntries(
    group.fields.filter((f) => f.type === "image").map((f) => [f.key, typeof current[f.key] === "string" ? mediaUrl(current[f.key] as string) : null]),
  );
  const filled = group.fields.filter((f) => f.type === "boolean" || !(current[f.key] === null || current[f.key] === undefined || current[f.key] === "")).length;
  const groups = Object.entries(schema);
  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Configure"
        title="Global Settings"
        subtitle="Brand, contact details, SEO and footer for the public site"
        stats={[
          { label: "Groups", value: groups.length },
          { label: `${group.label} fields`, value: group.fields.length },
          { label: "Filled in", value: filled, hint: filled === group.fields.length ? "complete" : `${group.fields.length - filled} not set` },
        ]}
      />
      {groups.length > 1 && (
        <Segmented label="Settings groups" items={groups.map(([key, g]) => ({ key, href: `/app/website/settings?tab=${key}`, on: key === active, label: g.label }))} />
      )}
      {/* Keyed by the saved values: after a save (the action redirects here) the panel goes back to read-only. */}
      <SettingsPanel key={`${active}:${JSON.stringify(current)}`} group={active} label={group.label} fields={group.fields} values={current} previews={previews} />
    </div>
  );
}
