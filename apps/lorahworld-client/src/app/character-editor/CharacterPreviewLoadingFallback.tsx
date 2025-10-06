"use client"

import type { ReactElement } from "react";
import { Loader2 } from "lucide-react"

export default function CharacterPreviewLoadingFallback({ message }: { message: string }): ReactElement {
  return (
    <div className="w-full h-full flex justify-center items-center">
      <div className="flex flex-row items-center justify-start gap-2 md:gap-4 lg:gap-6">
        <span className="font-light text-xs">{message}</span>
        <Loader2 className="w-12 h-12 animate-spin" />
      </div>
    </div>
  );
}
