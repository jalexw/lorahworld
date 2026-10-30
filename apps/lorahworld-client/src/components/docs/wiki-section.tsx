import type { ReactElement, ReactNode } from "react";
import Link from "next/link";
import { inPageWikiHref, WIKI_CONTENTS_ANCHOR } from "./wiki-contents";

/** The small "Back to contents" link beside a section heading. */
export function WikiContentsBackLink(): ReactElement {
  return (
    <Link
      href={inPageWikiHref(WIKI_CONTENTS_ANCHOR)}
      className="shrink-0 text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
    >
      Back to contents ↑
    </Link>
  );
}

export interface WikiSectionProps {
  anchor_id: string;
  title: string;
  /** A short paragraph under the heading. */
  description?: ReactNode;
  children: ReactNode;
}

/**
 * One titled section of a wiki article — the target of a row of the
 * article's "On this page" card, with a link back up to it. Server-safe.
 */
export default function WikiSection({
  anchor_id,
  title,
  description,
  children,
}: WikiSectionProps): ReactElement {
  return (
    <section id={anchor_id} className="flex scroll-mt-4 flex-col gap-4">
      <div className="flex flex-col gap-1">
        <div className="flex flex-row flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 className="text-2xl font-semibold">{title}</h2>
          <WikiContentsBackLink />
        </div>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {children}
    </section>
  );
}
