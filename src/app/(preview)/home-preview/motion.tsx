"use client";

import { useEffect, useRef, useState } from "react";

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** A figure that counts up once it is on screen. The server renders the final value. */
export function Count({ to, suffix }: { to: number; suffix: string }) {
  const [n, setN] = useState(to);
  const el = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const node = el.current;
    if (!node || calm()) return;
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const start = performance.now();
      const tick = (t: number) => {
        const p = Math.min(1, (t - start) / 1600);
        setN(Math.round(to * (1 - (1 - p) ** 3)));
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      setN(0);
      raf = requestAnimationFrame(tick);
    }, { threshold: 0.6 });
    io.observe(node);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [to]);
  return <span ref={el}>{n.toLocaleString("en-IN")}{suffix}</span>;
}

/** The roles section: the photo on the right follows the block being read on the left. */
export function RoleWatch({ count }: { count: number }) {
  useEffect(() => {
    const blocks = [...document.querySelectorAll<HTMLElement>("[data-role]")];
    const shots = [...document.querySelectorAll<HTMLElement>("[data-shot]")];
    const io = new IntersectionObserver((list) => {
      for (const e of list) {
        if (!e.isIntersecting) continue;
        const i = Number((e.target as HTMLElement).dataset.role);
        blocks.forEach((b, k) => b.toggleAttribute("data-on", k === i));
        shots.forEach((s, k) => s.toggleAttribute("data-on", k === i));
      }
    }, { rootMargin: "-45% 0px -45% 0px" });
    blocks.forEach((b) => io.observe(b));
    return () => io.disconnect();
  }, [count]);
  return null;
}
