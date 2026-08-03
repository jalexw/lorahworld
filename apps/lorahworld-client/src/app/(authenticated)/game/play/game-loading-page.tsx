"use client";

import useGameLoadingState from "@/hooks/useGameLoadingState";
import {
  gameInitialLoadingItemLabels,
  iterateLoadingStates,
  type GameInitialLoadingState,
} from "@/lib/GameInitialLoadingState";
import { Button, cn, VisuallyHidden } from "@schemavaults/ui";
import { CheckCircle, Loader2, LogOut, X } from "lucide-react";
import Link from "next/link";
import type { ReactElement } from "react";
import { useCancelLoadingGameHref } from "./CancelLoadingGameHrefContext";

interface CancelJoiningGameButtonProps {
  cancelLoadingHref: string;
}

function ExitToHomepage({ cancelLoadingHref }: CancelJoiningGameButtonProps): ReactElement {
  return (
    <div className="absolute top-4 right-4">
      <Link href={cancelLoadingHref}>
        <Button className="flex items-center justify-center hover:cursor-pointer p-2">
          <LogOut className="w-4 md:w-6 h-4 md:h-6" />
          <VisuallyHidden>Cancel joining game</VisuallyHidden>
        </Button>
      </Link>
    </div>
  );
}

function GameLoadingPage(): ReactElement {
  const loadingStates: GameInitialLoadingState = useGameLoadingState();
  const cancelLoadingHref = useCancelLoadingGameHref();

  return (
    <>
      <main
        className={cn(
          "w-screen h-screen inset-0 fixed",
          "flex flex-col",
          "justify-start items-center",
          "gap-4 md:gap-6 lg:gap-8",
        )}
      >
        <h1 className="text-4xl font-bold">@lorahworld/client</h1>
        <div className="flex flex-row justify-start items-center gap-4 md:gap-6 lg:gap-8">
          <h2 className="text-2xl">Loading game...</h2>
          <Loader2 className="animate-spin w-12 h-12" />
        </div>
        <div className="w-full md:max-w-[50vw] lg:max-w-[40vw] p-4 md:p-8">
          <ul className="flex flex-col justify-start items-stretch">
            {iterateLoadingStates(
              loadingStates,
              ([key, isLoading]): ReactElement => {
                const label: string = gameInitialLoadingItemLabels[key];
                return (
                  <li
                    key={key}
                    className={cn(
                      "w-full",
                      "flex flex-row",
                      "items-center justify-between",
                    )}
                  >
                    <span>{label}</span>
                    {isLoading ? (
                      <CheckCircle className="h-4 w-4 text-green-500" />
                    ) : (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    )}
                  </li>
                );
              },
            )}
          </ul>
        </div>
      </main>
      <ExitToHomepage cancelLoadingHref={cancelLoadingHref} />
    </>
  );
}

export default GameLoadingPage;
