import { mediaUrlBrowser } from "@/lib/media-browser";

/**
 * A child's photo over their initial (legacy `av-xl` / `avatar_letter`). The photo is decorative
 * (the name is always shown beside it) and painted as a background layer, so a photo that fails
 * to load leaves the initial visible instead of a broken-image icon.
 */
export function ChildAvatar({
  name,
  avatar,
  size = "size-12",
  className = "rounded-full text-lg",
}: {
  name: string;
  avatar?: string | null;
  size?: string;
  className?: string;
}) {
  const src = mediaUrlBrowser(avatar);
  return (
    <span
      aria-hidden
      className={`relative grid ${size} shrink-0 place-items-center overflow-hidden bg-brand font-semibold text-on-brand ring-2 ring-card ${className}`}
    >
      {[...name][0]?.toUpperCase()}
      {src && (
        <span
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url(${JSON.stringify(src)})` }}
        />
      )}
    </span>
  );
}
