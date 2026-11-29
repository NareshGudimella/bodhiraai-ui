"use client";

import Link from "next/link";
import { UiIcon } from "./ui-icon";
import { usePathname, useSearchParams } from "next/navigation";

/** `group` starts a labelled section in the sidebar (desktop) when it changes. */
export type NavItem = { label: string; href: string; icon?: string; group?: string };

/**
 * Sidebar links; the deepest matching item is highlighted. Render inside <Suspense>.
 * An item whose href carries a query (CMS "Success Stories") is active only on
 * exactly that URL; a plain item on the same path yields to it when the page
 * has one of that query's parameters (legacy cms layout: `fullUrlIs` / `! query('category')`).
 */
export function NavLinks({ items }: { items: NavItem[] }) {
  const path = usePathname();
  const search = useSearchParams();
  const active = activeHref(items, path, search);
  return <NavList items={items} active={active} />;
}

/** The href of the item to highlight for the current URL, if any. */
export function activeHref(items: NavItem[], path: string, search: URLSearchParams): string | undefined {
  const split = (href: string) => {
    const [p, q = ""] = href.split("?");
    return { path: p, query: new URLSearchParams(q) };
  };
  const exact = items.find((i) => {
    const h = split(i.href);
    // The item's own parameters must match; others (page, q) may ride along.
    return [...h.query].length > 0 && h.path === path && [...h.query].every(([k, v]) => search.get(k) === v);
  });
  if (exact) return exact.href;
  return items
    .filter((i) => {
      const h = split(i.href);
      if ([...h.query].length > 0) return false;
      if (path !== h.path && !path.startsWith(`${h.path}/`)) return false;
      // Yield to a sibling that owns a query parameter present on this page.
      const owned = items.some((o) => {
        const oh = split(o.href);
        return oh.path === h.path && [...oh.query].some(([k]) => search.has(k));
      });
      return !owned;
    })
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;
}

/** The same links without the current-page highlight (Suspense fallback / static shell). */
export function NavList({ items, active }: { items: NavItem[]; active?: string }) {
  return (
    <nav aria-label="Main" className="flex flex-col gap-0.5 px-3 pb-6 pt-2">
      {items.map((item, i) => [
        item.group && item.group !== items[i - 1]?.group && (
          <p key={`g-${item.group}`} className="nav-group mb-1 mt-5 px-3 text-[10.5px] font-semibold uppercase tracking-[.14em] text-sidebar-ink/60 first:mt-1">
            {item.group}
          </p>
        ),
        <Link
          key={item.href}
          href={item.href}
          aria-current={item.href === active ? "page" : undefined}
          title={item.label}
          className="nav-link group relative flex items-center gap-3 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm text-sidebar-ink transition-colors hover:bg-sidebar-hover hover:text-sidebar-strong aria-[current=page]:bg-sidebar-hover aria-[current=page]:font-semibold aria-[current=page]:text-sidebar-strong aria-[current=page]:before:absolute aria-[current=page]:before:inset-y-1.5 aria-[current=page]:before:-left-3 aria-[current=page]:before:w-[3px] aria-[current=page]:before:rounded-r aria-[current=page]:before:bg-brand focus-visible:outline-primary"
        >
          {item.icon && <span aria-hidden className="grid w-5 shrink-0 place-items-center text-base leading-none text-sidebar-ink/80 group-hover:text-sidebar-strong group-aria-[current=page]:text-brand"><UiIcon icon={item.icon} className="size-[18px]" /></span>}
          <span className="nav-label truncate">{item.label}</span>
        </Link>,
      ])}
    </nav>
  );
}

// Fixed route words, shown as text; anything else in that position is a record (slug or id) and reads "Details".
const ROUTE_WORDS = new Set(["new", "edit", "attendance", "performance", "assignments", "subjects", "notifications", "settings", "chat", "profile", "badges", "plan", "students", "chapters", "lessons", "admins"]);

/** Top-bar trail: section / current page (/ New, Edit or Details below it). Render inside <Suspense>. */
export function Breadcrumbs({ items, section }: { items: NavItem[]; section: string }) {
  const path = usePathname();
  const search = useSearchParams();
  const href = activeHref(items, path, search);
  const item = items.find((i) => i.href === href);
  const rest = item ? path.slice(item.href.split("?")[0].length).split("/").filter(Boolean) : [];
  const last = rest.at(-1);
  // A record's slug / public_id (or old numeric id) reads "Details", as the numeric id did. Fixed route words and the
  // CMS pages and posts, which were always addressed by slug, keep their text.
  const isRoute = ROUTE_WORDS.has(last ?? "") || item?.href === "/app/website/pages" || item?.href === "/app/website/posts";
  const tail = last ? (isRoute ? last.replace(/[-_]/g, " ") : "Details") : undefined;
  return (
    <nav aria-label="Breadcrumb" className="min-w-0">
      <ol className="flex min-w-0 items-center gap-1.5 text-sm text-ink-3">
        <li className="hidden shrink-0 sm:block">{section}</li>
        {item && (
          <>
            <li aria-hidden className="hidden sm:block">/</li>
            <li className="min-w-0 truncate">
              {tail ? <Link href={item.href} className="hover:text-ink hover:underline">{item.label}</Link> : <span aria-current="page" className="font-semibold text-ink">{item.label}</span>}
            </li>
          </>
        )}
        {tail && (
          <>
            <li aria-hidden>/</li>
            <li aria-current="page" className="truncate font-semibold capitalize text-ink">{tail}</li>
          </>
        )}
      </ol>
    </nav>
  );
}
