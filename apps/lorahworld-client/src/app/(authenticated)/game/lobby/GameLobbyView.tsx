"use client";

import { Button, cn } from "@schemavaults/ui";
import { Caravan } from "lucide-react";
import Link from "next/link";
import type { ReactElement } from "react";

export default function GameLobbyView(): ReactElement {
  return (
    <main className={cn(
      "w-screen min-h-dvh",
      "p-2 md:p-4"
    )}>
      <Link href="/game/character-editor">
        <Button className="flex flex-row gap-2 items-center"><Caravan /> Character Editor</Button>
      </Link>
    </main>
  )
}
