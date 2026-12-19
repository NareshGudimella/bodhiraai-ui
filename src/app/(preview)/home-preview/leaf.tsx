/**
 * The page's picture: a young peepal (bodhi) leaf hanging from its stem, with one
 * subject written along each side vein. The veins draw themselves in on load (home.css).
 */
export const LEAF = "M300 112C332 66 424 58 484 112C562 182 558 306 500 392C448 466 368 502 336 574C319 614 313 682 322 752C302 690 288 618 264 574C232 502 152 466 100 392C42 306 38 182 116 112C176 58 268 66 300 112Z";
const RIB = "M300 0C296 40 300 80 300 112C300 300 300 520 322 748";

/** Subject, where its vein leaves the rib, and where it meets the edge. */
const VEINS: [string, number, number, number][] = [
  ["Science", 150, 521, 162],
  ["Mathematics", 172, 66, 192],
  ["Social Studies", 216, 538, 252],
  ["English", 244, 62, 288],
  ["Computer Science", 286, 528, 338],
  ["Mental Maths", 316, 84, 372],
  ["Sanskrit", 358, 486, 412],
  ["EVS / GK", 390, 146, 446],
  ["Hindi", 432, 420, 478],
];

type P = [number, number];
const pts = (y: number, x2: number, y2: number): [P, P, P, P] => {
  const dx = x2 - 300, dy = y2 - y;
  return [[300, y], [300 + dx * 0.35, y + dy * 0.1], [300 + dx * 0.72, y + dy * 0.45], [x2, y2]];
};
const path = (p: P[]) => `M${p[0]}C${p[1]} ${p[2]} ${p[3]}`;
const at = (p: P[], t: number): P => {
  const u = 1 - t, w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
  return [0, 1].map((k) => Math.round(w.reduce((s, c, i) => s + c * p[i][k], 0))) as P;
};
/** Fine cross-veins, and the small unlabelled veins towards the tip. */
const TIP = ([[470, 222, 518], [500, 366, 530], [538, 258, 572], [566, 334, 592]] as const).map(([y, x2, y2]) => path(pts(y, x2, y2))).join("");
const NET = VEINS.map(([, y, x2, y2]) => {
  const p = pts(y, x2, y2), s = Math.sign(x2 - 300);
  return [0.12, 0.24, 0.36, 0.48, 0.6, 0.72, 0.84].map((t) => {
    const [x, v] = at(p, t);
    return `M${x} ${v}q${s * 15} 30 ${s * 12} 76`;
  }).join("");
}).join("");

export function Leaf() {
  return (
    <svg className="leaf" viewBox="0 0 600 760" role="group" aria-label="The nine subjects on Bodhira.ai, written along the veins of a bodhi leaf">
      <defs>
        <linearGradient id="lf" x1="0" y1="0" x2=".5" y2="1"><stop offset="0" stopColor="#FFC3A6" /><stop offset="1" stopColor="#EC8660" /></linearGradient>
        <linearGradient id="ls" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stopColor="#F29C79" /><stop offset="1" stopColor="#D66C48" /></linearGradient>
        <clipPath id="lc"><path d={LEAF} /></clipPath>
      </defs>
      <g className="blade">
        <path d={LEAF} fill="url(#lf)" />
        <g clipPath="url(#lc)">
          <path d="M300 60V300C300 480 306 640 322 760H620V60Z" fill="url(#ls)" />
          <path d={NET} fill="none" stroke="#FFE9DD" strokeWidth="1" opacity=".34" />
          <path d={TIP} fill="none" stroke="#FFEFE6" strokeWidth="1.8" opacity=".8" />
        </g>
        <path d={LEAF} fill="none" stroke="#FFDCCB" strokeWidth="1.6" opacity=".8" />
      </g>
      <path className="rib" d={RIB} pathLength={1} fill="none" stroke="#FFEFE6" strokeWidth="5" strokeLinecap="round" />
      {VEINS.map(([name, y, x2, y2], i) => {
        const p = pts(y, x2, y2), right = x2 > 300;
        return (
          <a key={name} href="/courses" className="vein" style={{ "--i": i } as React.CSSProperties}>
            <path className="draw" d={path(p)} pathLength={1} fill="none" stroke="#FFEFE6" strokeWidth="2.6" strokeLinecap="round" />
            <path id={`v${i}`} d={path(right ? p : [...p].reverse())} fill="none" stroke="transparent" strokeWidth="46" />
            <text dy="-9" textAnchor={right ? "start" : "end"}>
              <textPath href={`#v${i}`} startOffset={right ? "11%" : "89%"}>{name}</textPath>
            </text>
          </a>
        );
      })}
    </svg>
  );
}

/** A plain leaf shape for the background and the falling leaves. */
export function Shade({ className }: { className: string }) {
  return <svg className={className} viewBox="0 0 600 760" aria-hidden="true"><path d={LEAF} /><path d={RIB} className="line" /></svg>;
}
