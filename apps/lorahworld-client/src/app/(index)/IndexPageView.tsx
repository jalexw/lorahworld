"use client";

import type { ReactElement } from "react";
import usePreloadGameEffect from "./usePreloadGameEffect";
import { Button } from "@schemavaults/ui";
import { AuthActionButtons } from "@schemavaults/auth-ui";

import Link from "next/link";
import { Caravan } from "lucide-react";

export default function IndexPageView(): ReactElement {
  usePreloadGameEffect();

  return (
    <main className="flex flex-col items-center justify-start gap-4 md:gap-6 lg:gap-8">
      <h1 className="text-4xl font-bold py-8">@lorahworld/client</h1>

      <AuthActionButtons />
    </main>
  )
}
