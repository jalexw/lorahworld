"use client";

import type { ReactElement } from "react";
import ConnectionForm from "./ConnectionForm";
import usePreloadGameEffect from "./usePreloadGameEffect";
import { Button } from "@schemavaults/ui";
import Link from "next/link";
import { Caravan } from "lucide-react";

export default function IndexPageView(): ReactElement {
  usePreloadGameEffect();

  return (
    <main className="flex flex-col items-center justify-start gap-4 md:gap-6 lg:gap-8">
      <h1 className="text-4xl font-bold py-8">@lorahworld/client</h1>
      <div className="flex flex-row">
        <Link href="/character-editor">
          <Button className="flex flex-row gap-2 items-center"><Caravan /> Character Editor</Button>
        </Link>

      </div>
      <ConnectionForm />
    </main>
  )
}
