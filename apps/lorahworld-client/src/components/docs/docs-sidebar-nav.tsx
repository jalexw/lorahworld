"use client";

import type { ReactElement } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@schemavaults/ui";
import {
  DOCS_NAVIGATION,
  DOCS_TOOL_LINKS,
  isDocsNavigationEntryActive,
  type DocsNavigationEntry,
} from "./docs-navigation";

const LINK_CLASS_NAMES = [
  "flex flex-row flex-nowrap items-center gap-2",
  "rounded-md border px-3 py-2 text-sm transition-colors",
] as const satisfies readonly string[];

const INACTIVE_LINK_CLASS_NAMES =
  "border-transparent text-muted-foreground hover:bg-muted/60 hover:text-foreground" as const satisfies string;

/**
 * The wiki's page list: a sidebar on desktop, a horizontally scrolling row of
 * chips above the article on narrow screens. The tool links sit after a
 * divider at the end of the list, since they lead out of the wiki.
 */
export default function DocsSidebarNav(): ReactElement {
  const pathname: string = usePathname();

  return (
    <nav
      aria-label="Wiki pages"
      className={cn(
        "shrink-0 lg:w-56",
        "max-lg:-mx-1 max-lg:overflow-x-auto max-lg:px-1 max-lg:pb-1",
      )}
    >
      <ul
        className={cn(
          "flex gap-1",
          "max-lg:flex-row max-lg:flex-nowrap",
          "lg:flex-col lg:sticky lg:top-4",
        )}
      >
        {DOCS_NAVIGATION.map((entry: DocsNavigationEntry) => {
          const active: boolean = isDocsNavigationEntryActive(entry, pathname);
          const Icon = entry.icon;
          return (
            <li key={entry.href} className="max-lg:shrink-0">
              <Link
                href={entry.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  ...LINK_CLASS_NAMES,
                  active
                    ? "border-border bg-muted font-medium text-foreground"
                    : INACTIVE_LINK_CLASS_NAMES,
                )}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden />
                {entry.label}
              </Link>
            </li>
          );
        })}

        <li
          role="presentation"
          className={cn(
            "shrink-0 bg-border",
            "max-lg:mx-1 max-lg:w-px",
            "lg:my-1 lg:h-px",
          )}
        />

        {DOCS_TOOL_LINKS.map((entry: DocsNavigationEntry) => {
          const Icon = entry.icon;
          return (
            <li key={entry.href} className="max-lg:shrink-0">
              <Link
                href={entry.href}
                className={cn(...LINK_CLASS_NAMES, INACTIVE_LINK_CLASS_NAMES)}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden />
                {entry.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
