"use client";

import "@schemavaults/theme/globals.css"

import type { PropsWithChildren } from "react";
import { LazyFramerMotionProvider, Toaster, TooltipProvider } from '@schemavaults/ui'

export default function ClientGlobalProviders({ children }: PropsWithChildren) {
  return (
    <LazyFramerMotionProvider>
      <TooltipProvider>
        {children}
        <Toaster />
      </TooltipProvider>
    </LazyFramerMotionProvider>
  )
}
