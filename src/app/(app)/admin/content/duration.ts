/** "45 min", "2 h 10 min" (not in legacy, 2026-11-29). Plain module: used by the server page and the client browser. */
export const span = (sec: number) => {
  const m = Math.round(sec / 60);
  return m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}` : `${m} min`;
};
