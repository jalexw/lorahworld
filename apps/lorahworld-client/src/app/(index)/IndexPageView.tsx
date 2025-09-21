"use client";

import type { ReactElement } from "react";
import ConnectionForm from "./ConnectionForm";
import usePreloadGameEffect from "./usePreloadGameEffect";

export default function IndexPageView(): ReactElement {
  usePreloadGameEffect();

  return (
    <main className="flex flex-col items-center justify-start">
      <h1 className="text-4xl font-bold p-12">@lorahworld/client</h1>
      <ConnectionForm />
    </main>
  )
}
