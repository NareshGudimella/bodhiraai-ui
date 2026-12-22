import { connection } from "next/server";
import { settingResolver } from "@/lib/site";

/** D&B's live seal frame (as D&B gives it to registered companies); it names the company from the site it is on. */
const SEAL_FRAME = "https://dunsregistered.dnb.com/SealAuthentication.aspx?Cid=1";

/**
 * not in legacy (2026-12-22, owner): Dun & Bradstreet's live D-U-N-S® Registered seal, floating in the
 * bottom-right corner of every public page (Web Studio → Settings → D&B → "Show D&B's live seal floating…",
 * on until switched off). Styled with its own small stylesheet, so it looks the same in the site layout
 * and in the homepage redesign, which have different stylesheets. `lift`: sits above the site's
 * back-to-top button. The frame is allowed in security-headers.mjs (frame-src).
 */
export async function DunsFloatingSeal({ lift = false }: { lift?: boolean }) {
  await connection();
  const setting = await settingResolver();
  if (["0", "false", "off", "no"].includes(setting("dnb.floating_seal", "1").trim().toLowerCase())) return null;
  return (
    <>
      <style>{CSS}</style>
      <div className="duns-float" data-lift={lift || undefined}>
        <iframe
          src={SEAL_FRAME}
          title="Dun & Bradstreet D-U-N-S Registered seal"
          width={114}
          height={97}
          loading="lazy"
          scrolling="no"
        />
      </div>
    </>
  );
}

const CSS = `.duns-float{position:fixed;right:16px;bottom:16px;z-index:40;width:114px;height:97px;line-height:0;transform-origin:100% 100%}
.duns-float[data-lift]{bottom:88px}
.duns-float iframe{display:block;width:114px;height:97px;border:0;overflow:hidden;background:transparent}
@media (max-width:640px){.duns-float{transform:scale(.72);right:10px}}
@media print{.duns-float{display:none}}`;
