import type { ReactElement, ReactNode } from "react";
import Link from "next/link";

export interface WikiLinkChipProps {
  href: string;
  label: string;
  /** A pixel-art icon (an item's or a spell's), drawn before the label. */
  iconPath?: string | undefined;
}

/**
 * A small bordered link to another wiki entry, with an optional icon — the
 * cross-links under a wiki entry's stat list. Server-safe: plain class
 * strings, no hooks.
 */
export function WikiLinkChip({ href, label, iconPath }: WikiLinkChipProps): ReactElement {
  return (
    <Link
      href={href}
      className="flex flex-row items-center gap-1.5 rounded-md border px-2 py-1 text-xs transition-colors hover:bg-muted/60"
    >
      {iconPath && (
        <img
          src={iconPath}
          alt=""
          aria-hidden
          width={16}
          height={16}
          className="h-4 w-4 select-none object-contain [image-rendering:pixelated]"
        />
      )}
      <span className="font-medium text-foreground">{label}</span>
    </Link>
  );
}

export interface WikiLinkRowProps {
  label: string;
  children: ReactNode;
}

/** A labelled row of link chips. */
export function WikiLinkRow({ label, children }: WikiLinkRowProps): ReactElement {
  return (
    <div className="flex flex-row flex-wrap items-center gap-2 text-sm text-muted-foreground">
      <span>{label}</span>
      {children}
    </div>
  );
}
