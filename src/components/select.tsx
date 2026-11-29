"use client";

import {
  Children,
  Fragment,
  isValidElement,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
  type SelectHTMLAttributes,
} from "react";
import { createPortal } from "react-dom";

type Opt = { value: string; label: ReactNode; text: string; disabled: boolean; group?: string };

/** Plain text of option children (strings, numbers, nested arrays). */
function textOf(node: ReactNode): string {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) return textOf(node.props.children);
  return "";
}

/** `<option>`s (also inside `<optgroup>`s, fragments and arrays) in document order. */
function readOptions(children: ReactNode, group?: string, out: Opt[] = []): Opt[] {
  Children.forEach(children, (child) => {
    if (!isValidElement<{ children?: ReactNode; value?: unknown; disabled?: boolean; label?: string }>(child)) return;
    if (child.type === Fragment) readOptions(child.props.children, group, out);
    else if (child.type === "optgroup") readOptions(child.props.children, child.props.label, out);
    else if (child.type === "option") {
      const text = textOf(child.props.children);
      out.push({ value: child.props.value == null ? text : String(child.props.value), label: child.props.children, text, disabled: !!child.props.disabled, group });
    }
  });
  return out;
}

/** Search box from this many options; shorter lists (yes/no, status) open as a plain list. */
const SEARCH_FROM = 6;

/**
 * Drop-in for `<select>`: same props and `<option>`/`<optgroup>` children, shown as a
 * styled list with a search box. A hidden native `<select>` keeps the value, so forms,
 * `required`, `defaultValue`, controlled `value` and `onChange` work unchanged.
 * `id`, `className`, `disabled`, `autoFocus` and `aria-*` go to the visible button. not in legacy
 */
export function Select({ id, className, children, disabled, autoFocus, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  const aria: Record<string, unknown> = {};
  const native: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rest)) (k.startsWith("aria-") ? aria : native)[k] = v;

  const options = useMemo(() => readOptions(children), [children]);
  const selRef = useRef<HTMLSelectElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  const [value, setValue] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [pos, setPos] = useState<{ left: number; width: number; top?: number; bottom?: number }>();
  const [invalid, setInvalid] = useState(false);
  // Where the list renders: inside a modal <dialog> when the select is in one (the dialog sits above the page).
  const [host, setHost] = useState<Element | null>(null);

  // The native select is the source of truth (defaultValue, controlled value, remounts).
  useLayoutEffect(() => {
    const v = selRef.current?.value ?? "";
    if (v !== value) setValue(v);
  });
  useEffect(() => {
    const sel = selRef.current;
    const form = sel?.form;
    if (!sel) return;
    const sync = () => setValue(sel.value);
    const onReset = () => setTimeout(sync); // after the browser restores defaults (React 19 resets forms after actions)
    const onInvalid = () => setInvalid(true);
    sel.addEventListener("change", sync);
    sel.addEventListener("invalid", onInvalid);
    form?.addEventListener("reset", onReset);
    return () => {
      sel.removeEventListener("change", sync);
      sel.removeEventListener("invalid", onInvalid);
      form?.removeEventListener("reset", onReset);
    };
  }, []);

  const searchable = options.length >= SEARCH_FROM;
  const q = query.trim().toLowerCase();
  const shown = useMemo(
    () => (q ? options.filter((o) => o.text.toLowerCase().includes(q) || (o.group ?? "").toLowerCase().includes(q)) : options),
    [options, q],
  );
  const current = options.find((o) => o.value === value) ?? options[0];

  const place = useCallback(() => {
    const r = btnRef.current?.getBoundingClientRect();
    if (!r) return;
    const below = window.innerHeight - r.bottom;
    const width = Math.max(r.width, 220);
    const left = Math.min(r.left, window.innerWidth - width - 8);
    setPos(below < 300 && r.top > below ? { left, width, bottom: window.innerHeight - r.top + 4 } : { left, width, top: r.bottom + 4 });
  }, []);

  const openList = (initial = "") => {
    if (disabled) return;
    place();
    setHost(btnRef.current?.closest("dialog") ?? document.body);
    setQuery(initial);
    const i = options.findIndex((o) => o.value === value);
    setActive(initial ? 0 : Math.max(0, i));
    setOpen(true);
  };
  const close = (focus = true) => {
    setOpen(false);
    if (focus) btnRef.current?.focus();
  };
  const choose = (o: Opt) => {
    if (o.disabled) return;
    const sel = selRef.current;
    if (sel && sel.value !== o.value) {
      sel.value = o.value;
      sel.dispatchEvent(new Event("input", { bubbles: true }));
      sel.dispatchEvent(new Event("change", { bubbles: true })); // runs React onChange and auto-submit handlers
    }
    setValue(o.value);
    setInvalid(false);
    close();
  };

  useEffect(() => {
    if (!open) return;
    (searchable ? searchRef.current : listRef.current)?.focus();
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!listRef.current?.parentElement?.contains(t) && !btnRef.current?.contains(t)) close(false);
    };
    const onScroll = (e: Event) => {
      if (!listRef.current?.contains(e.target as Node)) place();
    };
    document.addEventListener("pointerdown", onDown);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", place);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", place);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per open
  }, [open]);

  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-i="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  const step = (from: number, dir: 1 | -1) => {
    for (let i = from + dir; i >= 0 && i < shown.length; i += dir) if (!shown[i].disabled) return i;
    return from;
  };
  const onListKey = (e: KeyboardEvent) => {
    if (e.key === "ArrowDown") setActive((a) => step(a, 1));
    else if (e.key === "ArrowUp") setActive((a) => step(a, -1));
    else if (e.key === "Home") setActive(step(-1, 1));
    else if (e.key === "End") setActive(step(shown.length, -1));
    else if (e.key === "Enter") shown[active] && choose(shown[active]);
    else if (e.key === "Escape") close();
    else if (e.key === "Tab") return close(false);
    else return;
    e.preventDefault();
  };
  const onButtonKey = (e: KeyboardEvent) => {
    if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
      e.preventDefault();
      openList();
    } else if (searchable && e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) {
      e.preventDefault();
      openList(e.key); // start typing to search
    }
  };

  const empty = !current || current.value === "";
  const optionId = (i: number) => `${listId}-${i}`;

  return (
    <span className="relative block min-w-0">
      <button
        ref={btnRef}
        id={id}
        type="button"
        disabled={disabled}
        autoFocus={autoFocus}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        {...aria}
        {...(invalid && { "aria-invalid": true })}
        onClick={() => (open ? close() : openList())}
        onKeyDown={onButtonKey}
        className={`${className ?? ""} flex! items-center gap-2 text-left disabled:cursor-not-allowed disabled:opacity-60`}
      >
        <span className={`min-w-0 flex-1 truncate ${empty ? "text-ink-3" : ""}`}>{current?.label ?? " "}</span>
        <svg aria-hidden viewBox="0 0 20 20" className={`size-4 shrink-0 text-ink-3 transition-transform ${open ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m5 7.5 5 5 5-5" />
        </svg>
      </button>
      <select
        ref={selRef}
        {...native}
        disabled={disabled}
        tabIndex={-1}
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-px w-full opacity-0"
      >
        {children}
      </select>
      {open && pos && host &&
        createPortal(
          <div
            style={{ position: "fixed", left: pos.left, width: pos.width, top: pos.top, bottom: pos.bottom }}
            className="z-[1000] overflow-hidden rounded-xl bg-card text-sm text-ink shadow-xl ring-1 ring-line"
          >
            {searchable && (
              <div className="border-b border-line p-2">
                <div className="flex items-center gap-2 rounded-lg bg-page px-2.5 ring-1 ring-line focus-within:ring-2 focus-within:ring-primary/40">
                  <svg aria-hidden viewBox="0 0 20 20" className="size-4 shrink-0 text-ink-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <circle cx="9" cy="9" r="5.5" />
                    <path d="m13.5 13.5 3 3" />
                  </svg>
                  <input
                    ref={searchRef}
                    role="combobox"
                    aria-expanded
                    aria-controls={listId}
                    aria-activedescendant={shown[active] ? optionId(active) : undefined}
                    aria-label="Search options"
                    placeholder="Search…"
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setActive(0);
                    }}
                    onKeyDown={onListKey}
                    className="w-full bg-transparent py-1.5 text-sm outline-none placeholder:text-ink-3"
                  />
                </div>
              </div>
            )}
            <div
              ref={listRef}
              id={listId}
              role="listbox"
              tabIndex={searchable ? -1 : 0}
              aria-activedescendant={!searchable && shown[active] ? optionId(active) : undefined}
              onKeyDown={searchable ? undefined : onListKey}
              className="max-h-72 overflow-y-auto overscroll-contain p-1 outline-none"
            >
              {shown.length === 0 && <p className="px-3 py-6 text-center text-ink-3">No matches for “{query.trim()}”</p>}
              {shown.map((o, i) => (
                <Fragment key={`${o.group ?? ""}:${o.value}:${i}`}>
                  {o.group !== undefined && o.group !== shown[i - 1]?.group && (
                    <p role="presentation" className="px-3 pb-1 pt-2.5 text-[11px] font-semibold uppercase tracking-wide text-ink-3">{o.group}</p>
                  )}
                  <div
                    id={optionId(i)}
                    data-i={i}
                    role="option"
                    aria-selected={o.value === value}
                    aria-disabled={o.disabled || undefined}
                    onPointerMove={() => !o.disabled && setActive(i)}
                    onClick={() => choose(o)}
                    className={`flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 ${o.disabled ? "cursor-not-allowed opacity-50" : ""} ${i === active ? "bg-primary-light" : ""} ${o.value === value ? "font-medium text-primary-dark" : ""}`}
                  >
                    <span className={`min-w-0 flex-1 ${o.value === "" ? "text-ink-3" : ""}`}>{o.label}</span>
                    {o.value === value && (
                      <svg aria-hidden viewBox="0 0 20 20" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="m4.5 10.5 3.5 3.5 7.5-8" />
                      </svg>
                    )}
                  </div>
                </Fragment>
              ))}
            </div>
          </div>,
          host,
        )}
    </span>
  );
}
