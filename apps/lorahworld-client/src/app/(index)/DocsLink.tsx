"use client";

import type { ReactElement } from "react";
import { Button } from "@schemavaults/ui";
import { BookOpen } from "lucide-react";
import Link from "next/link";

/**
 * The wiki reads only from game data compiled into the client, so it is
 * offered from the index page without signing in or connecting to a server.
 */
export default function DocsLink(): ReactElement {
  return (
    <div className="flex flex-col items-center gap-1">
      <Link href="/docs" className="flex flex-col items-stretch">
        <Button
          variant="outline"
          className="w-full hover:cursor-pointer flex flex-row gap-2 flex-nowrap"
        >
          <BookOpen className="h-4 w-4" /> Wiki
        </Button>
      </Link>
      <p className="text-xs text-muted-foreground">
        Browse the items and spells in the game — no sign in required.
      </p>
    </div>
  );
}
