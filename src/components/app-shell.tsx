"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { logout } from "@/lib/auth-actions";
import { forgetBranding } from "@/lib/branding";
import { returnToAccount } from "@/lib/impersonation-actions";
import { SIDEBAR_KEY } from "@/lib/appearance";
import type { NavItem } from "./nav-links";
import { UiIcon } from "./ui-icon";

/*
 * not in legacy (2026-11-29): the app shell's interactive pieces. The command menu (⌘K / Ctrl K)
 * jumps to any page in the signed-in role's navigation; the profile menu holds account links
 * and sign-out; the collapse button turns the desktop sidebar into an icon rail (remembered in
 * this browser, applied before paint by APPEARANCE_SCRIPT).
 */

const Icon = ({ d, className = "size-4" }: { d: string; className?: string }) => (
  <svg aria-hidden viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`}>
    <path d={d} />
  </svg>
);
const SEARCH = "M9 15A6 6 0 1 0 9 3a6 6 0 0 0 0 12Zm4.5-1.5L17 17";

/* ── Sidebar collapse ──────────────────────────────────────────────── */

const listeners = new Set<() => void>();
const readCollapsed = () => document.documentElement.getAttribute("data-sidebar") === "collapsed";

export function SidebarCollapse() {
  const collapsed = useSyncExternalStore(
    (fn) => (listeners.add(fn), () => listeners.delete(fn)),
    readCollapsed,
    () => false,
  );
  const toggle = () => {
    const next = !collapsed;
    if (next) document.documentElement.setAttribute("data-sidebar", "collapsed");
    else document.documentElement.removeAttribute("data-sidebar");
    try {
      localStorage.setItem(SIDEBAR_KEY, next ? "collapsed" : "open");
    } catch {}
    listeners.forEach((fn) => fn());
  };
  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={collapsed}
      aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
      title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
      className="sidebar-collapse mx-3 mb-4 mt-auto hidden items-center gap-3 rounded-lg px-3 py-1.5 text-sm text-sidebar-ink/80 transition hover:bg-sidebar-hover hover:text-sidebar-strong md:flex"
    >
      <Icon d={collapsed ? "M8 5l5 5-5 5M3 4v12" : "M12 5l-5 5 5 5M17 4v12"} className="size-4" />
      <span className="nav-label">Collapse</span>
    </button>
  );
}

/* ── Command menu ──────────────────────────────────────────────────── */

export function CommandMenu({ items }: { items: NavItem[] }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [at, setAt] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const router = useRouter();

  const results = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    const all = [...items, { label: "Settings", href: "/app/settings", icon: "⚙️", group: "Account" }].filter(
      (it, i, a) => a.findIndex((x) => x.href === it.href) === i,
    );
    return all.filter((it) => words.every((w) => `${it.label} ${it.group ?? ""}`.toLowerCase().includes(w)));
  }, [items, q]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const go = (href: string) => {
    setOpen(false);
    setQ("");
    router.push(href);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="group flex h-9 items-center gap-2 rounded-lg border border-line bg-page/60 px-2.5 text-sm text-ink-3 transition hover:border-ink-3/40 hover:bg-card md:w-72"
        aria-label="Search pages (Ctrl K)"
      >
        <Icon d={SEARCH} />
        <span className="hidden flex-1 text-left md:block">Search or jump to…</span>
        <kbd className="hidden rounded border border-line bg-card px-1.5 py-px font-sans text-[10px] font-medium text-ink-3 md:block">⌘K</kbd>
      </button>
      <dialog
        ref={dialog}
        onClose={() => setOpen(false)}
        onClick={(e) => e.target === dialog.current && setOpen(false)}
        aria-label="Search pages"
        className="mx-auto mt-[12vh] w-[min(36rem,calc(100vw-2rem))] overflow-hidden rounded-xl bg-card p-0 text-ink shadow-2xl ring-1 ring-line backdrop:bg-ink/30 backdrop:backdrop-blur-[2px]"
      >
        {open && (
          <div
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") { e.preventDefault(); setAt((i) => Math.min(i + 1, results.length - 1)); }
              if (e.key === "ArrowUp") { e.preventDefault(); setAt((i) => Math.max(i - 1, 0)); }
              if (e.key === "Enter" && results[at]) { e.preventDefault(); go(results[at].href); }
            }}
          >
            <div className="flex items-center gap-2 border-b border-line px-4">
              <Icon d={SEARCH} className="size-4 text-ink-3" />
              <input
                autoFocus
                value={q}
                onChange={(e) => { setQ(e.target.value); setAt(0); }}
                placeholder="Search pages…"
                aria-label="Search pages"
                role="combobox"
                aria-expanded
                aria-controls="command-results"
                aria-activedescendant={results[at] ? `cmd-${at}` : undefined}
                className="h-12 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-ink-3"
              />
              <kbd className="rounded border border-line px-1.5 py-px text-[10px] text-ink-3">Esc</kbd>
            </div>
            <ul id="command-results" role="listbox" className="max-h-80 overflow-y-auto p-2">
              {results.length ? results.map((it, i) => (
                <li key={it.href} id={`cmd-${i}`} role="option" aria-selected={i === at}>
                  <button
                    type="button"
                    onMouseEnter={() => setAt(i)}
                    onClick={() => go(it.href)}
                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm ${i === at ? "bg-primary-light text-ink" : "text-ink-2"}`}
                  >
                    <span aria-hidden className="grid w-5 place-items-center text-ink-3"><UiIcon icon={it.icon} className="size-4" /></span>
                    <span className="flex-1 truncate">{it.label}</span>
                    {it.group && <span className="text-[11px] text-ink-3">{it.group}</span>}
                  </button>
                </li>
              )) : <li className="px-3 py-6 text-center text-sm text-ink-3">No page matches “{q}”.</li>}
            </ul>
            <p className="flex gap-3 border-t border-line bg-page/50 px-4 py-2 text-[11px] text-ink-3">
              <span>↑↓ to move</span><span>↵ to open</span><span>Esc to close</span>
            </p>
          </div>
        )}
      </dialog>
    </>
  );
}

/* ── Profile menu ──────────────────────────────────────────────────── */

export function ProfileMenu({ name, role, detail, impersonating, logoutLabel, signInUrl }: {
  name: string; role: string; detail?: string; impersonating: boolean; logoutLabel: string;
  /** not in legacy (2026-12-05): the institution's own sign-in page (its branding is on). */
  signInUrl?: string;
}) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", away); document.removeEventListener("keydown", esc); };
  }, [open]);
  const initial = name.trim().charAt(0).toUpperCase();
  const item = "flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-sm text-ink-2 transition hover:bg-primary-light hover:text-ink";
  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex items-center gap-2.5 rounded-lg p-1 pr-2 transition hover:bg-primary-light"
      >
        <span aria-hidden className="grid size-8 place-items-center rounded-full bg-brand text-sm font-semibold text-on-brand">{initial}</span>
        <span className="hidden max-w-44 text-left leading-tight lg:block">
          <span className="block truncate text-sm font-medium text-ink">{name}</span>
          <span className="block truncate text-[11px] text-ink-3">{role}</span>
        </span>
        <Icon d="M6 8l4 4 4-4" className="hidden size-3.5 text-ink-3 lg:block" />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-full z-50 mt-2 w-64 rounded-xl bg-card p-1.5 shadow-xl ring-1 ring-line">
          <div className="border-b border-line px-2.5 pb-2.5 pt-1.5">
            <p className="truncate text-sm font-semibold text-ink">{name}</p>
            <p className="truncate text-xs text-ink-3">{role}{detail ? ` · ${detail}` : ""}</p>
          </div>
          <div className="py-1">
            <Link role="menuitem" href="/app/settings" onClick={() => setOpen(false)} className={item}><Icon d="M10 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM16 10l1.5-1-1.5-2.6-1.7.4-1.4-.8L12.4 4H9.6l-.5 2-1.4.8L6 6.4 4.5 9 6 10l-1.5 1L6 13.6l1.7-.4 1.4.8.5 2h2.8l.5-2 1.4-.8 1.7.4L17.5 11 16 10Z" />Settings</Link>
            {signInUrl && (
              <button
                type="button"
                role="menuitem"
                onClick={() => void navigator.clipboard.writeText(signInUrl).then(() => (setCopied(true), setTimeout(() => setCopied(false), 2000)))}
                className={item}
              >
                <Icon d="M8 12l4-4M7 9L5.5 10.5a2.5 2.5 0 0 0 3.5 3.5L10.5 13M13 11l1.5-1.5A2.5 2.5 0 0 0 11 6L9.5 7" />
                <span className="min-w-0"><span className="block">{copied ? "Link copied" : "Copy your sign-in page link"}</span><span className="block text-[11px] text-ink-3">Your institution&apos;s sign-in page</span></span>
              </button>
            )}
            <Link role="menuitem" href="/app/settings#appearance" onClick={() => setOpen(false)} className={item}><Icon d="M10 3a7 7 0 1 0 0 14c1 0 1.5-.8 1-1.7-.6-1 0-2.3 1.2-2.3H14a3 3 0 0 0 3-3c0-3.9-3.1-7-7-7Z" />Appearance</Link>
          </div>
          <div className="border-t border-line pt-1">
            {impersonating && (
              <form action={returnToAccount} onSubmit={forgetBranding}>
                <button role="menuitem" className={item}><Icon d="M8 6L4 10l4 4M4 10h9a3 3 0 0 0 0-6h-1" />Return to my account</button>
              </form>
            )}
            <form action={logout} onSubmit={forgetBranding}>
              <button role="menuitem" className={`${item} hover:text-danger`}><Icon d="M12 14l4-4-4-4M16 10H8M10 16H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h5" />{logoutLabel}</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
