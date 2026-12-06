import { connection } from "next/server";
import { Suspense } from "react";
import { getChrome } from "@/lib/site-api";

type Props = { path: string; alt: string; width: number; height: number; className?: string };

/** The replaced file (Web Studio → Settings → General, or Site Images), read per request; the bundled one if none or the API is down. */
async function Resolved({ path, alt, ...img }: Props) {
  await connection(); // per request: the build must not need the API
  const src = await getChrome()
    .then((c) => c.images[path])
    .catch(() => undefined);
  // eslint-disable-next-line @next/next/no-img-element -- a CMS-replaceable logo
  return <img src={src ?? `/${path}`} alt={alt} {...img} />;
}

/** not in legacy (2026-12-06): a bundled logo that Web Studio can replace, for pages outside the marketing layout. */
export function SiteLogo(props: Props) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- the bundled logo while the override loads
    <Suspense fallback={<img src={`/${props.path}`} alt={props.alt} width={props.width} height={props.height} className={props.className} />}>
      <Resolved {...props} />
    </Suspense>
  );
}
