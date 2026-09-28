"use client";

import type { ReactElement } from "react";
import { cn } from "@schemavaults/ui";
import { Check } from "lucide-react";
import {
  FIRST_JOIN_STEPS,
  firstJoinStepIndex,
  type FirstJoinStepId,
} from "./first-join-flow";

/** Numbered dots for the welcome flow's steps, the finished ones ticked. */
export default function WelcomeStepIndicator({
  step,
}: {
  step: FirstJoinStepId;
}): ReactElement {
  const activeIndex: number = firstJoinStepIndex(step);
  return (
    <ol
      aria-label="Welcome steps"
      className="flex flex-row items-center justify-center gap-2 text-sm"
    >
      {FIRST_JOIN_STEPS.map((candidate, index) => {
        const done: boolean = index < activeIndex;
        const active: boolean = index === activeIndex;
        return (
          <li
            key={candidate.id}
            aria-current={active ? "step" : undefined}
            className="flex flex-row items-center gap-2"
          >
            {index > 0 && (
              <span
                aria-hidden="true"
                className={cn(
                  "h-px w-6 sm:w-10",
                  done || active ? "bg-primary" : "bg-border",
                )}
              />
            )}
            <span
              className={cn(
                "flex h-6 w-6 items-center justify-center rounded-full border text-xs font-semibold",
                active && "border-primary bg-primary text-primary-foreground",
                done && "border-primary text-primary",
                !active && !done && "border-border text-muted-foreground",
              )}
            >
              {done ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : index + 1}
            </span>
            <span
              className={cn(
                "font-medium",
                active ? "text-foreground" : "text-muted-foreground",
              )}
            >
              {candidate.title}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
