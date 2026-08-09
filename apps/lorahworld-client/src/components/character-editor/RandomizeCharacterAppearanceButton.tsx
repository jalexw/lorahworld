"use client";

import { Button, Tooltip, TooltipContent, TooltipTrigger } from "@schemavaults/ui";
import useRandomizeCharacterAppearance from "./hooks/useRandomizeCharacterAppearance";
import type { ReactElement } from "react";
import { Dices } from "lucide-react";

export default function RandomizeCharacterAppearanceButton(): ReactElement {
  const randomizeCharacter = useRandomizeCharacterAppearance();

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          onClick={(e): void => {
            e.preventDefault();
            randomizeCharacter();
          }}
          className="flex flex-row gap-2 flex-nowrap"
        >
          <Dices className="h-4 w-4" />
          Randomize Character
        </Button>
      </TooltipTrigger>
      <TooltipContent>
        Roll a random appearance for the character you are editing
      </TooltipContent>
    </Tooltip>
  );
}
