"use client";

import type { ReactElement } from "react";
import { Button } from "@schemavaults/ui";
import { Sparkles } from "lucide-react";
import Link from "next/link";

/**
 * The characters page's empty state. The guided welcome flow is the friendly
 * way to make a first character; the plain create form below still works.
 */
export default function NoCharactersYet(): ReactElement {
  return (
    <div className="flex flex-col items-start gap-2 rounded-md border border-dashed border-border p-4">
      <p className="text-sm font-light">
        You don&apos;t have any characters yet. Create one to join the game!
      </p>
      <Link href="/game/welcome">
        <Button size="sm" className="flex flex-row items-center gap-2">
          <Sparkles className="h-4 w-4" />
          Create your first character
        </Button>
      </Link>
    </div>
  );
}
