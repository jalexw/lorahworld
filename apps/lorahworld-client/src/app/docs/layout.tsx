import "server-only";
import type { ReactElement, ReactNode } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@schemavaults/ui";
import { House } from "lucide-react";
import {
  DOCS_DESCRIPTION,
  DocsPlayNowFab,
  DocsSidebarNav,
} from "@/components/docs";

/**
 * The wiki shell: a header that gets back to the index page and the page list
 * beside the article. The wiki needs neither an account nor a game server —
 * every number it shows comes from the shared game data compiled into the
 * client — so it lives outside the `(authenticated)` route group. A floating
 * "Play now" button offers the way into the game from every wiki page.
 */
export default function DocsLayout({
  children,
}: {
  children: ReactNode;
}): ReactElement {
  return (
    <div className="h-full w-full overflow-y-auto">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-4 md:gap-6 md:py-6">
        <header className="flex flex-row flex-wrap items-center justify-between gap-2 border-b pb-4">
          <div className="flex flex-col">
            <Link href="/docs" className="font-display text-xl font-bold tracking-wide text-primary hover:underline">
              Lorahworld Wiki
            </Link>
            <p className="text-sm text-muted-foreground">{DOCS_DESCRIPTION}</p>
          </div>
          <Link href="/" className="flex flex-col items-stretch">
            <Button
              variant="outline"
              size="sm"
              className="hover:cursor-pointer flex flex-row gap-2 flex-nowrap"
            >
              <House className="h-4 w-4" /> Home
            </Button>
          </Link>
        </header>

        <div className="flex flex-col gap-4 lg:flex-row lg:gap-8">
          <DocsSidebarNav />
          <main className="min-w-0 grow pb-24">{children}</main>
        </div>
      </div>
      <DocsPlayNowFab />
    </div>
  );
}

export const metadata: Metadata = {
  title: {
    default: "Lorahworld | Wiki",
    template: "Lorahworld Wiki | %s",
  },
  description: DOCS_DESCRIPTION,
};
