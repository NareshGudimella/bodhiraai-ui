"use client";

import { useEffect, useRef, useState } from "react";

/**
 * The opening picture: a book whose cover opens on load (CSS, so it works before
 * this script runs), then turns its pages by itself. Each spread is a real photo
 * on the left and a piece of the app on the right. A click on the arrows or dots
 * takes over from the automatic turning.
 */
type Photos = { watch: string; learn: string; practise: string; teach: string; home: string; logo: string };

const QUIZ = ["heavier than water", "less dense than water", "colder than water"];
const WEEK = [["M", 82], ["T", 91], ["W", 76], ["T", 95], ["F", 88], ["S", 64]] as const;
const LEAVES = 6;

/** A YouTube link as its privacy-friendly embed, or null for any other link (played as a file). */
function youtube(url: string): string | null {
  try {
    const u = new URL(url), host = u.hostname.replace(/^www\./, "");
    const id = host === "youtu.be" ? u.pathname.slice(1) : host.endsWith("youtube.com") ? u.searchParams.get("v") ?? u.pathname.split("/").pop() : null;
    return id && /^[\w-]{6,}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0` : null;
  } catch {
    return null;
  }
}

export function Book({ p, video }: { p: Photos; video?: string }) {
  // Leaves turned to the left. The server renders the first spread; the cover opens with CSS.
  const [n, setN] = useState(1);
  const [auto, setAuto] = useState(true);
  const dialog = useRef<HTMLDialogElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!auto || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => setN((x) => (x >= LEAVES - 1 ? 1 : x + 1)), n === 1 ? 4200 : 3800);
    return () => clearTimeout(t);
  }, [auto, n]);

  const go = (to: number) => { setAuto(false); setN(Math.max(1, Math.min(LEAVES - 1, to))); };
  const photo = (src: string, label: string, alt: string) => (
    <figure className="ph"><img src={src} alt={alt} width={800} height={1000} /><figcaption>{label}</figcaption></figure>
  );
  const fronts = [
    <div key="c" className="cover">
      <img src={p.logo} alt="" width={1517} height={324} />
      <span className="ct">A complete learning platform</span>
      <span className="cs">Class 1 to Class 12</span>
    </div>,
    <div key="w" className="paper">
      <p className="pk">Video lessons</p>
      <p className="pt">How to watch a lesson</p>
      <div className="player" aria-hidden="true">
        <svg viewBox="0 0 160 96">
          <defs><linearGradient id="vg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1f3bb3" /><stop offset="1" stopColor="#0a1240" /></linearGradient></defs>
          <rect width="160" height="96" fill="url(#vg)" />
          <circle cx="128" cy="22" r="26" fill="#e8c870" opacity=".12" />
          <path d="M58 24h44v52a6 6 0 0 1-6 6H64a6 6 0 0 1-6-6z" fill="#ffffff22" stroke="#e8f0ff" strokeWidth="2.2" />
          <path d="M60 46q10-3 20 0t20 0v30a4 4 0 0 1-4 4H64a4 4 0 0 1-4-4z" fill="#7fa6ff" opacity=".8" />
          <g className="cube"><path d="M70 37l16-2 2 13-16 2z" fill="#fff" /><path d="M72 39l6-1" stroke="#cfe0ff" strokeWidth="1.2" /></g>
          <text x="8" y="13" fontSize="7" fill="#fff" fontWeight="700">States of matter</text>
          <text x="8" y="21" fontSize="5" fill="#b9c6ee">Science · Class 7 · Lesson 4</text>
          <text className="mark" x="108" y="74" fontSize="5.5" fill="#fff" opacity=".45">Ananya · 7B</text>
        </svg>
        <span className="tap">&#9654;</span>
        <span className="askbtn">Ask AI</span>
        <span className="bar"><i /></span>
        <span className="time">02:14 / 08:30</span>
      </div>
      <ol className="how">
        <li>Choose a subject, then a chapter</li>
        <li>Press play: lessons stream securely and can&rsquo;t be downloaded</li>
        <li>Have a doubt? Tap Ask AI for an answer from the lesson</li>
      </ol>
      <span className="pn">1</span>
    </div>,
    <div key="1" className="paper">
      <p className="pk">Ask AI</p>
      <p className="pt">A doubt, answered from the lesson</p>
      <p className="bq">Why does ice float?</p>
      <p className="ba">Water expands when it freezes, so ice is less dense than the water around it and floats on top.</p>
      <span className="pn">2</span>
    </div>,
    <div key="2" className="paper">
      <p className="pk">Chapter quiz</p>
      <p className="pt">Ice floats because it is</p>
      <ul className="qz">{QUIZ.map((q, i) => <li key={q} className={i === 1 ? "ok" : undefined}>{q}</li>)}</ul>
      <p className="sc"><b>8</b> / 10 correct</p>
      <span className="pn">3</span>
    </div>,
    <div key="3" className="paper">
      <p className="pk">Class 7B</p>
      <p className="pt">Attendance this week</p>
      <div className="wk">{WEEK.map(([d, v], i) => <div key={i}><i style={{ height: `${v}%` }} /><span>{d}</span></div>)}</div>
      <p className="sc"><b>96%</b> present today</p>
      <span className="pn">4</span>
    </div>,
    <div key="4" className="paper">
      <p className="pk">For parents</p>
      <p className="pt">Ananya&rsquo;s day</p>
      <dl className="dy">
        <div><dt>Attendance</dt><dd>Present</dd></div>
        <div><dt>Lesson</dt><dd>States of matter</dd></div>
        <div><dt>Quiz</dt><dd>8 / 10</dd></div>
        <div><dt>Live class</dt><dd>Tomorrow 10:00</dd></div>
      </dl>
      <span className="pn">5</span>
    </div>,
  ];
  const backs = [
    photo(p.watch, "Watch", "A student taking notes while her teacher explains a lesson on a laptop"),
    photo(p.learn, "Ask", "A smiling student with a headset asking a question during a lesson"),
    photo(p.practise, "Practise", "Two students in uniform writing answers in class"),
    photo(p.teach, "Teach", "A teacher explaining a circuit diagram on an interactive smart board"),
    photo(p.home, "Stay close", "A mother and her son following a lesson together on a tablet"),
    <div key="e" className="paper end" />,
  ];

  return (
    <div className="bookbox">
      <div className="book" role="group" aria-roledescription="book" aria-label="A tour of Bodhira.ai">
        <div className="inner" data-closed={n === 0 || undefined}>
          <div className="base" />
          {fronts.map((front, i) => {
            const turned = i < n;
            return (
              <div key={i} className={`leaf${i === 0 ? " first" : ""}`} data-turned={turned || undefined} style={{ zIndex: turned ? i + 1 : LEAVES * 2 - i }}>
                <div className="face front" aria-hidden={turned || (i > n) || undefined}>{front}</div>
                <div className="face back" aria-hidden={!(turned && i === n - 1) || undefined}>{backs[i]}</div>
              </div>
            );
          })}
        </div>
      </div>
      <div className="pager">
        <button type="button" onClick={() => go(n - 1)} disabled={n <= 1} aria-label="Previous page">&larr;</button>
        {[1, 2, 3, 4, 5].map((k) => <button key={k} type="button" className="dot" aria-label={`Page ${k}`} aria-current={n === k || undefined} onClick={() => go(k)} />)}
        <button type="button" onClick={() => go(n + 1)} disabled={n >= LEAVES - 1} aria-label="Next page">&rarr;</button>
      </div>
      {video && (
        <button type="button" className="btn watch" onClick={() => { setAuto(false); setPlaying(true); dialog.current?.showModal(); }}>
          &#9654; Watch a real lesson
        </button>
      )}
      <p className="sample">App pages show sample data</p>
      {video && (
        <dialog ref={dialog} className="vid" aria-label="Lesson video" onClose={() => setPlaying(false)} onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}>
          <button type="button" className="x" aria-label="Close video" onClick={() => dialog.current?.close()}>&times;</button>
          {playing && (youtube(video)
            ? <iframe src={youtube(video)!} title="Lesson video" allow="autoplay; encrypted-media; fullscreen" allowFullScreen />
            : <video src={video} controls autoPlay playsInline controlsList="nodownload" />)}
        </dialog>
      )}
    </div>
  );
}
