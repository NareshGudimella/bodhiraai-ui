"use client";

import { useEffect, useRef, useState } from "react";
import { Icon, type IconName } from "@/components/site/icons";

/**
 * Every subject in one box that behaves like a real box of cards: gravity follows
 * the tilt (mouse on a computer, the phone itself on a phone), shaking throws the
 * cards about, and a card can be picked up and thrown. Without JavaScript, or for
 * people who ask for reduced motion, it stays a plain grid of links.
 */
type Item = { name: string; sub?: string; icon?: IconName; coin?: boolean; chip?: boolean };

const ITEMS: Item[] = [
  { name: "Mathematics", sub: "Concepts and practice", icon: "calculator" },
  { name: "Science", sub: "Physics, chemistry, biology", icon: "flask" },
  { name: "English", sub: "Reading and grammar", icon: "bookOpen" },
  { name: "Hindi", sub: "व्याकरण एवं साहित्य", icon: "pen" },
  { name: "Social Studies", sub: "History, civics, geography", icon: "globe" },
  { name: "Computer Science", sub: "Coding and digital skills", icon: "code" },
  { name: "EVS / GK", sub: "Environment and awareness", icon: "sprout" },
  { name: "Sanskrit", sub: "Language and grammar", icon: "languages" },
  { name: "Mental Maths", sub: "Speed and reasoning", icon: "zap" },
  // Topics the site already names inside those subjects, and Computer Applications from the catalogue.
  ...["Physics", "Chemistry", "Biology", "History", "Geography", "Civics", "Grammar", "Writing", "Coding", "Digital skills", "Computer Applications", "Reasoning", "Environment"].map((name) => ({ name, chip: true })),
  { name: "1–5", coin: true },
  { name: "6–8", coin: true },
  { name: "9–10", coin: true },
  { name: "11–12", coin: true },
];

type Body = { x: number; y: number; w: number; h: number; vx: number; vy: number; r: number; inside: boolean };
const G = 2800; // px/s² of gravity
const MAX_TILT = (42 * Math.PI) / 180;

export function SubjectBox() {
  const box = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState(false);
  const [phone, setPhone] = useState<"no" | "ask" | "on">("no");
  const api = useRef<{ shake: () => void; tilt: (a: number) => void } | null>(null);

  useEffect(() => {
    const el = box.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const tiles = [...el.querySelectorAll<HTMLElement>("[data-tile]")];
    let W = 0, H = 0, bodies: Body[] = [];
    let tilt = 0, target = 0, raf = 0, last = 0, visible = false, started = false;
    let drag: { i: number; dx: number; dy: number; px: number; py: number; t: number; moved: boolean } | null = null;

    const measure = () => { W = el.clientWidth; H = el.clientHeight; };
    const start = () => {
      measure();
      bodies = tiles.map((t, i) => {
        const w = t.offsetWidth, h = t.offsetHeight;
        return { x: Math.random() * Math.max(1, W - w), y: -h - i * 46 - Math.random() * 60, w, h, vx: (Math.random() - 0.5) * 200, vy: 0, r: 0, inside: false };
      });
      setLive(true);
      started = true;
      // Phone: offer tilt where the device has sensors (iPhone asks for permission first).
      if (matchMedia("(pointer: coarse)").matches && "DeviceOrientationEvent" in window) setPhone("ask");
    };

    const step = (dt: number) => {
      tilt += (target - tilt) * Math.min(1, dt * 6);
      const gx = Math.sin(tilt) * G, gy = Math.cos(tilt) * G;
      for (const [i, b] of bodies.entries()) {
        if (drag?.i === i) continue;
        b.vx += gx * dt; b.vy += gy * dt;
        b.vx *= 0.995; b.vy *= 0.995;
        b.x += b.vx * dt; b.y += b.vy * dt;
      }
      const rest = new Set<Body>();
      for (let it = 0; it < 12; it++) {
        for (let i = 0; i < bodies.length; i++) {
          const a = bodies[i];
          for (let j = i + 1; j < bodies.length; j++) {
            const b = bodies[j];
            const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
            const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
            if (ox <= 0 || oy <= 0) continue;
            // A held card doesn't give way; the other one takes the whole push.
            const wa = drag?.i === i ? 0 : drag?.i === j ? 1 : 0.5, wb = 1 - wa;
            if (ox < oy) {
              const s = a.x + a.w / 2 < b.x + b.w / 2 ? -1 : 1;
              a.x += s * ox * wa; b.x -= s * ox * wb;
              const rel = a.vx - b.vx;
              if (s * rel < 0) { const m = (a.vx + b.vx) / 2; a.vx = m - rel * 0.1; b.vx = m + rel * 0.1; }
            } else {
              const s = a.y + a.h / 2 < b.y + b.h / 2 ? -1 : 1;
              a.y += s * oy * wa; b.y -= s * oy * wb;
              const rel = a.vy - b.vy;
              if (s * rel < 0) { const m = (a.vy + b.vy) / 2; a.vy = m - rel * 0.1; b.vy = m + rel * 0.1; }
              // The card on top rests on the one below; if it hangs over the edge, it tips off.
              const [up, low] = s < 0 ? [a, b] : [b, a];
              rest.add(up);
              const off = up.x + up.w / 2 - (low.x + low.w / 2);
              if (Math.abs(off) > low.w * 0.3) up.vx += Math.sign(off) * 900 * dt;
            }
          }
        }
        for (const b of bodies) {
          if (b.x < 0) { b.x = 0; b.vx = Math.abs(b.vx) * 0.3; }
          if (b.x + b.w > W) { b.x = W - b.w; b.vx = -Math.abs(b.vx) * 0.3; }
          if (b.y + b.h > H) { b.y = H - b.h; b.vy = -Math.abs(b.vy) * 0.25; rest.add(b); }
          if (b.y >= 0) b.inside = true;
          if (b.inside && b.y < 0) { b.y = 0; b.vy = Math.abs(b.vy) * 0.3; }
        }
      }
      // Friction once a frame for cards resting on something; light enough that a tilt slides them.
      for (const b of rest) b.vx *= Math.pow(0.4, dt);
    };

    const draw = () => {
      bodies.forEach((b, i) => {
        b.r += (Math.max(-12, Math.min(12, b.vx * 0.012)) - b.r) * 0.2;
        tiles[i].style.transform = `translate3d(${b.x}px, ${b.y}px, 0) rotate(${b.r}deg)`;
      });
      el.style.setProperty("--tilt", `${(tilt * 180) / Math.PI / 11}deg`);
    };

    const loop = (t: number) => {
      const dt = Math.min(1 / 30, (t - last) / 1000 || 1 / 60);
      last = t;
      step(dt);
      draw();
      if (visible) raf = requestAnimationFrame(loop);
    };
    const run = () => { cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(loop); };

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) { if (!started) start(); run(); }
    }, { threshold: 0.25 });
    io.observe(el);

    const shake = () => {
      for (const b of bodies) { b.vy -= 700 + Math.random() * 700; b.vx += (Math.random() - 0.5) * 1200; }
    };
    api.current = { shake, tilt: (a) => { target = Math.max(-MAX_TILT, Math.min(MAX_TILT, a)); } };

    // Computer: the mouse tilts the box; a quick swipe across it shakes it.
    let lastMove = { x: 0, t: 0 }, lastShake = 0;
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      if (e.pointerType === "mouse") target = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (r.width / 2))) * MAX_TILT;
      const now = performance.now(), speed = Math.abs(e.clientX - lastMove.x) / Math.max(1, now - lastMove.t);
      if (e.pointerType === "mouse" && !drag && speed > 4 && now - lastShake > 700) { lastShake = now; shake(); }
      lastMove = { x: e.clientX, t: now };
      if (drag) {
        const b = bodies[drag.i], x = e.clientX - r.left - drag.dx, y = e.clientY - r.top - drag.dy, dt = Math.max(8, now - drag.t) / 1000;
        b.vx = (x - b.x) / dt; b.vy = (y - b.y) / dt;
        b.x = Math.max(0, Math.min(W - b.w, x)); b.y = Math.max(0, Math.min(H - b.h, y));
        if (Math.hypot(e.clientX - drag.px, e.clientY - drag.py) > 6) drag.moved = true;
        drag.t = now;
      }
    };
    const onLeave = () => { target = 0; };
    const onDown = (e: PointerEvent) => {
      const i = tiles.findIndex((t) => t.contains(e.target as Node));
      if (i < 0 || !started) return;
      const r = el.getBoundingClientRect(), b = bodies[i];
      drag = { i, dx: e.clientX - r.left - b.x, dy: e.clientY - r.top - b.y, px: e.clientX, py: e.clientY, t: performance.now(), moved: false };
      el.setPointerCapture(e.pointerId);
      tiles[i].dataset.held = "";
    };
    const onUp = () => {
      if (!drag) return;
      const { i, moved } = drag;
      delete tiles[i].dataset.held;
      // A card that was thrown isn't also opened.
      if (moved) tiles[i].addEventListener("click", (ev) => ev.preventDefault(), { once: true, capture: true });
      drag = null;
    };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
    const onResize = () => { measure(); };
    addEventListener("resize", onResize);


    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      removeEventListener("resize", onResize);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
      api.current = null;
    };
  }, []);

  useEffect(() => {
    if (phone !== "on") return;
    let base: number | null = null, prev = 0, lastShake = 0;
    const onTilt = (e: DeviceOrientationEvent) => {
      const turn = (screen.orientation?.angle ?? 0) % 180 !== 0;
      const raw = turn ? (e.beta ?? 0) * Math.sign(screen.orientation.angle || 90) : e.gamma ?? 0;
      api.current?.tilt((raw * Math.PI) / 180);
    };
    const onMotion = (e: DeviceMotionEvent) => {
      const a = e.accelerationIncludingGravity;
      if (!a) return;
      const m = Math.hypot(a.x ?? 0, a.y ?? 0, a.z ?? 0);
      if (base === null) base = m;
      const now = performance.now();
      if (Math.abs(m - prev) > 14 && now - lastShake > 600) { lastShake = now; api.current?.shake(); }
      prev = m;
    };
    addEventListener("deviceorientation", onTilt);
    addEventListener("devicemotion", onMotion);
    return () => { removeEventListener("deviceorientation", onTilt); removeEventListener("devicemotion", onMotion); };
  }, [phone]);

  const allowTilt = async () => {
    type Ask = { requestPermission?: () => Promise<string> };
    try {
      const o = (DeviceOrientationEvent as unknown as Ask).requestPermission;
      const m = (DeviceMotionEvent as unknown as Ask).requestPermission;
      if (o && (await o()) !== "granted") return;
      if (m) await m().catch(() => undefined);
      setPhone("on");
    } catch {
      // Permission refused or unavailable: the box still works by touch.
    }
  };

  return (
    <div className="sbox-wrap">
      <div className="sbox-bar">
        <p>{phone === "on" ? "Tilt or shake your phone" : phone === "ask" ? "Drag a card, or turn on tilt" : "Move your mouse to tilt the box. Drag a card to throw it."}</p>
        <div>
          {phone === "ask" && <button type="button" className="sbtn gold" onClick={allowTilt}>Turn on tilt</button>}
          <button type="button" className="sbtn" onClick={() => api.current?.shake()} disabled={!live}>Shake</button>
        </div>
      </div>
      <div ref={box} className={`sbox${live ? " live" : ""}`}>
        <ul aria-label="Subjects and classes">
          {ITEMS.map((it) => (
            <li key={it.name} data-tile className={it.coin ? "coin" : it.chip ? "chip" : "tile"}>
              <a href="/courses" draggable={false}>
                {it.coin ? (
                  <><small>Class</small><b>{it.name}</b></>
                ) : it.chip ? (
                  it.name
                ) : (
                  <>
                    {it.icon && <span className="ic"><Icon name={it.icon} size={20} /></span>}
                    <span className="tx"><strong>{it.name}</strong><span lang={it.name === "Hindi" ? "hi" : undefined}>{it.sub}</span></span>
                  </>
                )}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
