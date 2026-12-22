"use client";

import { useEffect, useState } from "react";

/**
 * The opening picture: a book whose cover opens on load (CSS, so it works before
 * this script runs), then turns its pages by itself. Each spread is a real photo
 * on the left and a piece of the app on the right. A click on the arrows or dots
 * takes over from the automatic turning.
 */
type Photos = { learn: string; practise: string; teach: string; home: string; logo: string };

const QUIZ = ["heavier than water", "less dense than water", "colder than water"];
const WEEK = [["M", 82], ["T", 91], ["W", 76], ["T", 95], ["F", 88], ["S", 64]] as const;
const LEAVES = 5;

export function Book({ p }: { p: Photos }) {
  // Leaves turned to the left. The server renders the first spread; the cover opens with CSS.
  const [n, setN] = useState(1);
  const [auto, setAuto] = useState(true);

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
    <div key="1" className="paper">
      <p className="pk">Ask AI</p>
      <p className="pt">A doubt, answered from the lesson</p>
      <p className="bq">Why does ice float?</p>
      <p className="ba">Water expands when it freezes, so ice is lighter than the water around it.</p>
      <span className="pn">1</span>
    </div>,
    <div key="2" className="paper">
      <p className="pk">Chapter quiz</p>
      <p className="pt">Ice floats because it is</p>
      <ul className="qz">{QUIZ.map((q, i) => <li key={q} className={i === 1 ? "ok" : undefined}>{q}</li>)}</ul>
      <p className="sc"><b>8</b> / 10 correct</p>
      <span className="pn">2</span>
    </div>,
    <div key="3" className="paper">
      <p className="pk">Class 7B</p>
      <p className="pt">Attendance this week</p>
      <div className="wk">{WEEK.map(([d, v], i) => <div key={i}><i style={{ height: `${v}%` }} /><span>{d}</span></div>)}</div>
      <p className="sc"><b>96%</b> present today</p>
      <span className="pn">3</span>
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
      <span className="pn">4</span>
    </div>,
  ];
  const backs = [
    photo(p.learn, "Learn", "A student examining a flask in the school laboratory"),
    photo(p.practise, "Practise", "Two young students working at their desks"),
    photo(p.teach, "Teach", "A teacher helping a student with his written work"),
    photo(p.home, "Stay close", "A mother and her son following a lesson on a tablet"),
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
        {[1, 2, 3, 4].map((k) => <button key={k} type="button" className="dot" aria-label={`Page ${k}`} aria-current={n === k || undefined} onClick={() => go(k)} />)}
        <button type="button" onClick={() => go(n + 1)} disabled={n >= LEAVES - 1} aria-label="Next page">&rarr;</button>
      </div>
      <p className="sample">App pages show sample data</p>
    </div>
  );
}
