"use client";

// 2026-11-30: loaded in the browser (not in legacy)

import { useSearchParams } from "next/navigation";
import { PageSkeleton, usePageData } from "@/components/browser-page";
import { ConfirmButton } from "@/components/confirm-button";
import {
  EmptyState,
  PageHero,
  Panel,
  Segmented,
  StatusPill,
  heroPrimary,
} from "@/components/kit";
import { ModalButton } from "@/components/kit-dialog";
import { deleteMenuItem, reorderMenu } from "@/lib/cms-actions";
import type { MenuItem } from "@/lib/cms-api";
import { ItemForm } from "./item-form";
import { ReloadContext, useAfterAction } from "../studio-browser";
import { dangerButton, plural, smallButton } from "../studio-ui";

/** Legacy `cms.menus.index`: one menu's items (top level, with children), the add form (a dialog, not in legacy). */
export function CmsMenusClient() {
  const menuKey = useSearchParams().get("menu") ?? "";
  const r = usePageData<{
    menus: { id: number; key: string; name: string }[];
    active: { key: string; name: string } | null;
    items: MenuItem[];
  }>("/cms/menus", { menu: menuKey }, "the menus");
  const after = useAfterAction(() => void r.reload());
  if (r.gate) return r.gate;
  if (!r.data) return <PageSkeleton />;
  const { menus, active, items } = r.data;
  const ids = items.map((i) => i.id);
  const move = (i: number, by: number) => {
    const next = [...ids];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    return after(reorderMenu.bind(null, active!.key, next));
  };
  const children = items.reduce((n, i) => n + (i.children?.length ?? 0), 0);
  const hidden = [...items, ...items.flatMap((i) => i.children ?? [])].filter(
    (i) => !i.is_active,
  ).length;
  const row = (item: MenuItem, child = false) => (
    <div
      className={`flex flex-wrap items-center gap-3 ${child ? "ml-4 border-l-2 border-line pl-4" : ""}`}
    >
      <span className="min-w-0 flex-1 basis-48">
        <span
          className={`block truncate ${child ? "text-sm text-ink-2" : "font-medium text-ink"}`}
        >
          {item.label}
        </span>
        <span className="flex flex-wrap gap-x-3 text-xs text-ink-3">
          <code className="truncate text-[12px]">{item.url}</code>
          {item.target === "_blank" && <span>Opens in a new tab ↗</span>}
          {item.icon && <span>{item.icon}</span>}
        </span>
      </span>
      <span className="flex items-center gap-1.5">
        {!item.is_active && <StatusPill tone="neutral">Hidden</StatusPill>}
        <ConfirmButton
          action={after(deleteMenuItem.bind(null, item.id))}
          message="Remove this item?"
          className={dangerButton}
        >
          Remove
        </ConfirmButton>
      </span>
    </div>
  );
  const add = active && (
    <ModalButton
      label="+ Add item"
      title="Add menu item"
      description={`To the ${active.name}.`}
      className={heroPrimary}
    >
      <ItemForm
        menuKey={active.key}
        parents={items.map((i) => ({ id: i.id, label: i.label }))}
      />
    </ModalButton>
  );
  return (
    <ReloadContext
      value={() => {
        void r.reload();
      }}
    >
      <div className="space-y-6">
        <PageHero
          eyebrow="Site"
          title="Menus"
          subtitle="Header and footer navigation"
          actions={add}
          stats={
            active
              ? [
                  { label: "Top-level items", value: items.length },
                  { label: "Sub-items", value: children },
                  {
                    label: "Hidden",
                    value: hidden,
                    hint: hidden ? "saved but not shown" : "everything shows",
                  },
                ]
              : undefined
          }
        />
        {active ? (
          <Panel
            title={active.name}
            subtitle={`${plural(items.length + children, "item")}, in display order.`}
            flush
            action={
              menus.length > 1 && (
                <Segmented
                  label="Menus"
                  items={menus.map((m) => ({
                    key: m.key,
                    href: `/app/website/menus?menu=${m.key}`,
                    on: active.key === m.key,
                    label: m.name,
                  }))}
                />
              )
            }
          >
            {items.length ? (
              <ol className="divide-y divide-line">
                {items.map((item, i) => (
                  <li
                    key={item.id}
                    className="flex items-start gap-4 px-5 py-4"
                  >
                    <span className="flex flex-col gap-1">
                      <form action={move(i, -1)}>
                        <button
                          className={smallButton}
                          disabled={i === 0}
                          aria-label={`Move ${item.label} up`}
                        >
                          ↑
                        </button>
                      </form>
                      <form action={move(i, 1)}>
                        <button
                          className={smallButton}
                          disabled={i === items.length - 1}
                          aria-label={`Move ${item.label} down`}
                        >
                          ↓
                        </button>
                      </form>
                    </span>
                    <div className="min-w-0 flex-1 space-y-3">
                      {row(item)}
                      {(item.children ?? []).map((c) => (
                        <div key={c.id}>{row(c, true)}</div>
                      ))}
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <EmptyState
                icon="☰"
                title="No items in this menu yet"
                action={add}
              />
            )}
          </Panel>
        ) : (
          <Panel>
            <EmptyState icon="☰" title="No menus" />
          </Panel>
        )}
      </div>
    </ReloadContext>
  );
}
