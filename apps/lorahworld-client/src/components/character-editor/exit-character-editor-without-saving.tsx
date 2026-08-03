"use client";

import { Button, Tooltip, TooltipContent, TooltipTrigger, VisuallyHidden } from "@schemavaults/ui";
import { DoorOpen } from "lucide-react";
import Link from "next/link";
import type { ReactElement } from "react";

export interface ExitCharacterEditorWithoutSavingButtonProps {
  href: string;
  className?: string;
}

export default function ExitCharacterEditorWithoutSavingButton(
  { href, className }: ExitCharacterEditorWithoutSavingButtonProps
): ReactElement {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Link href={href} className={className}>
          <Button className="flex items-center justify-center">
            <DoorOpen className="w-4 h-4 md:w-6 md:h-6" />
            <VisuallyHidden>Exit character editor without saving</VisuallyHidden>
          </Button>
        </Link>
      </TooltipTrigger>
      <TooltipContent>
        Exit character editor without saving
      </TooltipContent>
    </Tooltip>
  );
}
