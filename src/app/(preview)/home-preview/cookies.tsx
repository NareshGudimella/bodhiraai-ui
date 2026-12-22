"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { OPEN_EVENT, readConsent, saveConsent, subscribe, type ConsentValue } from "@/components/site/cookie-consent";

/**
 * The site's cookie banner in this design's styles (home.css): the same `bh_consent` cookie, wording and
 * "Cookie settings" reopen event as components/site/cookie-consent.tsx, which is styled for the original site.
 */
export function Cookies() {
  const stored = useSyncExternalStore(subscribe, () => readConsent() ?? "", () => "ssr");
  const [again, setAgain] = useState(false);
  useEffect(() => {
    const open = () => setAgain(true);
    window.addEventListener(OPEN_EVENT, open);
    return () => window.removeEventListener(OPEN_EVENT, open);
  }, []);
  if (stored !== "" && !again) return null;
  const pick = (v: ConsentValue) => {
    saveConsent(v);
    setAgain(false);
  };
  return (
    <div className="cookies" role="region" aria-labelledby="ck-title" onKeyDown={(e) => e.key === "Escape" && stored !== "" && setAgain(false)}>
      <h2 id="ck-title">Cookies on Bodhira.ai</h2>
      <p>
        We use necessary cookies to keep you signed in, remember your language and keep forms secure. With your permission we also use
        analytics cookies to understand how the site is used. <a href="/cookies">Read the Cookie Policy</a>
      </p>
      <div>
        <button type="button" className="btn small" onClick={() => pick("all")}>Accept all</button>
        <button type="button" className="btn small ghost" onClick={() => pick("necessary")}>Only necessary</button>
      </div>
    </div>
  );
}
