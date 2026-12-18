import Link from "next/link";
import { site } from "@/config/site";
import type { NewsSource } from "@/lib/types";
import { DiscordIcon, DocIcon, LinkIcon, SparkIcon, XIcon, YouTubeIcon } from "./icons";

/**
 * Logo provisional (marca "II" + wordmark). Reemplazar por el SVG oficial del
 * brand kit de ElevenLabs en /public/brand/ cuando lo tengan.
 */
export function Logo({ withEvent = true }: { withEvent?: boolean }) {
  return (
    <Link href="/" className="logo" aria-label={`${site.eventName}, inicio`}>
      <span className="logo-mark" aria-hidden>
        <span />
        <span />
      </span>
      <span>ElevenLabs</span>
      {withEvent && (
        <>
          <span className="logo-divider" aria-hidden />
          <span className="logo-event">Showcase</span>
        </>
      )}
    </Link>
  );
}

export function Orb({ wave = false, className = "" }: { wave?: boolean; className?: string }) {
  return (
    <div className={`orb ${className}`} aria-hidden>
      {wave && (
        <div className="orb-wave">
          {Array.from({ length: 7 }, (_, i) => (
            <span key={i} />
          ))}
        </div>
      )}
    </div>
  );
}

const SOURCES: Record<NewsSource, { label: string; Icon: typeof XIcon }> = {
  x: { label: "X", Icon: XIcon },
  discord: { label: "Discord", Icon: DiscordIcon },
  youtube: { label: "YouTube", Icon: YouTubeIcon },
  changelog: { label: "Changelog", Icon: SparkIcon },
  blog: { label: "Blog", Icon: DocIcon },
  link: { label: "Link", Icon: LinkIcon },
};

export const sourceLabel = (s: NewsSource) => SOURCES[s].label;

export function SourceBadge({ source, floating }: { source: NewsSource; floating?: boolean }) {
  const { label, Icon } = SOURCES[source];
  return (
    <span className={`badge badge-${source} ${floating ? "badge-floating" : ""}`}>
      <Icon />
      {label}
    </span>
  );
}
