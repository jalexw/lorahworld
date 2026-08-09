"use client";

import type { ReactElement } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@schemavaults/ui";
import {
  DOCS_NAVIGATION,
  isDocsNavigationEntryActive,
  type DocsNavigationEntry,
} from "./docs-navigation";

/**
 * The wiki's page list: a sidebar on desktop, a horizontally scrolling row of
 * chips above the article on narrow screens.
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
                  "flex flex-row flex-nowrap items-center gap-2",
                  "rounded-md border px-3 py-2 text-sm transition-colors",
                  active
                    ? "border-border bg-muted font-medium text-foreground"
                    : "border-transparent text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                )}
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
