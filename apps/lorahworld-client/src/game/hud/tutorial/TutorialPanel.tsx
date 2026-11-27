"use client";

import type { ReactNode } from "react";
import useTutorialStatusStore from "@/stores/useTutorialStatusStore";
import useTouchControlsStore from "@/stores/useTouchControlsStore";
import useActiveGamepadFamily from "@/game/controls/gamepad/useActiveGamepadFamily";
import { describeTutorialStatus, type TutorialWording } from "./tutorial-status";

/**
 * Top-centre card while the player is in the tutorial: which step of how
 * many, its title and what to do — worded for a gamepad while one is in
 * use, for the touch controls on a touch screen — and, in the training
 * yard, how many dummies they have knocked down. Nothing outside the
 * tutorial.
 */
export function TutorialPanel(): ReactNode {
  const status = useTutorialStatusStore((state) => state.status);
  const touch: boolean = useTouchControlsStore((state) => state.enabled);
  const gamepad = useActiveGamepadFamily();
  if (!status) {
    return null;
  }
  const wording: TutorialWording = gamepad
    ? { kind: "gamepad", family: gamepad }
    : { kind: touch ? "touch" : "keyboard" };
  const view = describeTutorialStatus(status, wording);
  return (
    <div
      className={`absolute left-1/2 -translate-x-1/2 flex flex-col gap-1 rounded-md border border-primary/40 bg-black/65 px-3 py-2 text-white shadow-lg pointer-events-none select-none ${touch ? "top-14 w-72 max-w-[calc(100vw-10rem)]" : "top-3 w-96 max-w-[calc(100vw-2rem)]"}`}
      aria-live="polite"
      data-testid="tutorial-panel"
    >
      <p className="text-[0.65rem] font-semibold uppercase tracking-widest text-primary/90">
        {view.step_label}
      </p>
      <p className="font-display text-base font-bold tracking-wide text-primary">{view.title}</p>
      <ul className={`flex flex-col gap-0.5 ${touch ? "text-[0.7rem]" : "text-xs"} text-white/90`}>
        {view.instructions.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      {view.progress_label !== null && view.progress_fraction !== null && (
        <>
          <div
            role="progressbar"
            aria-label={view.progress_label}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(view.progress_fraction * 100)}
            className="mt-1 h-1.5 w-full overflow-hidden rounded-full border border-white/30 bg-black/40"
          >
            <div
              className="h-full rounded-full bg-primary transition-[width] duration-300"
              style={{ width: `${view.progress_fraction * 100}%` }}
            />
          </div>
          <p className="text-xs text-white/80">{view.progress_label}</p>
        </>
      )}
    </div>
  );
}

export default TutorialPanel;
