"use client";

import { useEffect, useRef, useState } from "react";

const STEPS = [
  ["The student asks", "Stuck during a lesson, they ask in their own words. The answer comes from that lesson."],
  ["The quiz checks", "Every chapter ends in a short quiz, marked the moment it is finished."],
  ["The teacher steps in", "A class view shows who watched, who scored, and who needs help before the next period."],
  ["The parent sees it", "Lessons, scores and attendance in their own login, with a way to message the teacher."],
];
const CLASS = [["Ananya", 80], ["Farhan", 90], ["Kavya", 30], ["Rohit", 70], ["Sneha", 100]] as const;
const OPTIONS = ["heavier than water", "less dense than water", "colder than water", "saltier than water"];

/** One sample lesson seen by the student, teacher and parent. Plays through once when scrolled to; a click takes over. */
export function LessonStory() {
  const [on, setOn] = useState(0);
  const [auto, setAuto] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = box.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setAuto(true); io.disconnect(); }
    }, { threshold: 0.45 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!auto) return;
    const t = setTimeout(() => (on < STEPS.length - 1 ? setOn(on + 1) : setAuto(false)), 5200);
    return () => clearTimeout(t);
  }, [auto, on]);

  return (
    <div className="story" ref={box}>
      <div className="steps" role="group" aria-label="Follow the lesson">
        {STEPS.map(([title, text], i) => (
          <button key={title} type="button" aria-pressed={on === i} className={auto && on === i ? "playing" : undefined} onClick={() => { setAuto(false); setOn(i); }}>
            <strong>{title}</strong>
            <span>{text}</span>
          </button>
        ))}
      </div>
      <div className="screen">
        <p className="bar"><span>Class 7 Science</span><span>States of matter</span></p>
        <div className="scenes">
          <div className="scene ask" data-on={on === 0 || undefined} aria-hidden={on !== 0}>
            <svg viewBox="0 0 320 320" aria-hidden="true">
              <path d="M62 60H258V268Q258 290 236 290H84Q62 290 62 268Z" fill="#E4F3EF" />
              <path d="M66 138Q114 130 160 138T254 138V266Q254 286 234 286H86Q66 286 66 266Z" fill="#7CC4BC" />
              <g className="ice">
                <path d="M112 112L190 102L204 176L124 188Z" fill="#F4FCFB" />
                <path d="M190 102L214 116L226 182L204 176Z" fill="#C5E5E1" />
                <path d="M124 124L150 120M122 138L134 136" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
              </g>
              <path d="M66 148Q114 140 160 148T254 148V266Q254 286 234 286H86Q66 286 66 266Z" fill="#4BA59B" opacity=".55" />
              <path d="M62 52V268Q62 290 84 290H236Q258 290 258 268V52" fill="none" stroke="#0B3D33" strokeWidth="6" strokeLinecap="round" />
              <path d="M232 190h22M240 218h14M232 246h22" stroke="#0B3D33" strokeWidth="4" strokeLinecap="round" />
            </svg>
            <div>
              <p className="q">Why does ice float?</p>
              <p className="a">Water expands as it freezes. The same water takes up more room as ice, so ice is less dense than the water around it, and it floats.</p>
            </div>
          </div>
          <div className="scene quiz" data-on={on === 1 || undefined} aria-hidden={on !== 1}>
            <p className="big">Ice floats because it is</p>
            <ul>{OPTIONS.map((o, i) => <li key={o} className={i === 1 ? "right" : undefined}>{o}{i === 1 && <span>Correct</span>}</li>)}</ul>
            <p className="note">Chapter score: <b>8 out of 10</b></p>
          </div>
          <div className="scene class" data-on={on === 2 || undefined} aria-hidden={on !== 2}>
            <p className="big">Quiz scores, Class 7B</p>
            <ul>
              {CLASS.map(([name, n]) => (
                <li key={name} className={n < 50 ? "low" : undefined}><span>{name}</span><i><b style={{ width: `${n}%` }} /></i><span>{n / 10} / 10</span></li>
              ))}
            </ul>
            <p className="note">Kavya hasn&rsquo;t finished the lesson. Worth a word before the next class.</p>
          </div>
          <div className="scene home" data-on={on === 3 || undefined} aria-hidden={on !== 3}>
            <p className="big">Ananya&rsquo;s day</p>
            <dl>
              <div><dt>Attendance</dt><dd>Present</dd></div>
              <div><dt>Lesson watched</dt><dd>States of matter</dd></div>
              <div><dt>Quiz</dt><dd>8 out of 10</dd></div>
              <div><dt>Next live class</dt><dd>Tomorrow, 10:00</dd></div>
            </dl>
          </div>
        </div>
        <p className="sample">Sample lesson and names</p>
      </div>
    </div>
  );
}
