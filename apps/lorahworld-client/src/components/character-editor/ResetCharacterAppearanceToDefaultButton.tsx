"use client";

import { Button, Tooltip, TooltipContent, TooltipTrigger } from "@schemavaults/ui";
import useResetCharacterAppearance from "./hooks/useResetCharacterAppearance";
import type { ReactElement } from "react";
import { Trash2 } from "lucide-react";

export default function ResetCharacterAppearanceToDefaultButton(): ReactElement {
  const resetCharacter = useResetCharacterAppearance();

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          onClick={(e): void => {
            e.preventDefault();
            resetCharacter();
          }}
          className="flex flex-row gap-2 flex-nowrap"
        >
          <Trash2 className="h-4 w-4" />
          Reset Character
        </Button>
      </TooltipTrigger>
      <TooltipContent>
        Reset character appearance to default configuration
      </TooltipContent>
    </Tooltip>
  );
}
