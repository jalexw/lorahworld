"use client";

import "@schemavaults/theme/globals.css"

import type { PropsWithChildren } from "react";
import { Toaster, TooltipProvider } from '@schemavaults/ui'

export default function ClientGlobalProviders({ children }: PropsWithChildren) {
  return (
      <TooltipProvider>{children }<Toaster /></TooltipProvider>
  )
}
