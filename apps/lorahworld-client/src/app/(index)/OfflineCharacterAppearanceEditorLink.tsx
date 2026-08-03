"use client";

import type { ReactElement } from "react";
import { Button } from "@schemavaults/ui";
import { Palette } from "lucide-react";
import Link from "next/link";

/**
 * The offline character appearance editor needs neither an account nor a game
 * server, so it is offered straight from the index page.
 */
export default function OfflineCharacterAppearanceEditorLink(): ReactElement {
  return (
    <div className="flex flex-col items-center gap-1">
      <Link
        href="/offline-character-appearance-editor"
        className="flex flex-col items-stretch"
      >
        <Button
          variant="outline"
          className="w-full hover:cursor-pointer flex flex-row gap-2 flex-nowrap"
        >
          <Palette className="h-4 w-4" /> Character appearance editor
        </Button>
      </Link>
      <p className="text-xs text-muted-foreground">
        Design a character offline — no sign in, export the appearance as JSON.
      </p>
    </div>
  );
}
