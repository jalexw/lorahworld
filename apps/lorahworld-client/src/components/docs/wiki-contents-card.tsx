import type { ReactElement } from "react";
import Link from "next/link";
import { WikiLinkChip } from "./wiki-link-chips";
import { WIKI_CONTENTS_ANCHOR, type IWikiContentsGroup } from "./wiki-contents";

export interface WikiContentsCardProps {
  groups: readonly IWikiContentsGroup[];
}

const TITLE_ID = `${WIKI_CONTENTS_ANCHOR}-title` as const satisfies string;

/**
 * An article's "On this page" index, under its header: a row per section —
 * its title linked to the section, then a chip for every entry in it — so a
 * long page is jumped through rather than scrolled. Every section heading
 * links back here. Server-safe: plain class strings, no hooks.
 */
export default function WikiContentsCard({ groups }: WikiContentsCardProps): ReactElement {
  return (
    <nav
      id={WIKI_CONTENTS_ANCHOR}
      aria-labelledby={TITLE_ID}
      className="flex scroll-mt-4 flex-col gap-3 rounded-lg border bg-card p-4"
    >
      <h2 id={TITLE_ID} className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
        On this page
      </h2>
      <dl className="flex flex-col gap-3">
        {groups.map((group: IWikiContentsGroup) => (
          <div
            key={group.href}
            className="flex flex-col gap-1.5 md:grid md:grid-cols-[11rem_minmax(0,1fr)] md:gap-4"
          >
            <dt className="text-sm font-medium md:pt-1">
              <Link href={group.href} className="underline-offset-2 hover:underline">
                {group.title}
              </Link>
              {group.links.length > 0 && (
                <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                  {group.links.length}
                </span>
              )}
            </dt>
            {group.links.length > 0 && (
              <dd className="flex flex-row flex-wrap gap-1.5">
                {group.links.map((link) => (
                  <WikiLinkChip
                    key={link.href}
                    href={link.href}
                    label={link.label}
                    iconPath={link.icon_path}
                  />
                ))}
              </dd>
            )}
          </div>
        ))}
      </dl>
    </nav>
  );
}
