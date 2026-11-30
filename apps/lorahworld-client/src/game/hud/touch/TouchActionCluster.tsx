"use client";

import type { ReactElement } from "react";
import { ArrowBigUp, ChevronsDown, Hand, Swords } from "lucide-react";
import type { IGameActions } from "@/game/controls/game-actions";
import useTouchInputStore from "@/stores/useTouchInputStore";
import useLocalPlayerSwimStore from "@/stores/useLocalPlayerSwimStore";
import TouchActionButton from "./TouchActionButton";

export interface TouchActionClusterProps {
  /** The two hands of the controls (see `useCombatControls`). */
  actions: IGameActions;
}

/**
 * The right thumb's buttons, bottom-right: Attack (the "attack" hand —
 * held, like the left mouse button, to mine or draw a bow), Use (the "use"
 * hand: place, eat, open, harvest), Jump (held, like Space) and Crouch (a
 * toggle, where a keyboard holds Ctrl — a thumb cannot hold a third
 * button). Afloat they read Swim up and Dive, which is what they do there.
 * Laid out as a square with the biggest, most-used button under the
 * thumb's resting place.
 */
export default function TouchActionCluster({
  actions,
}: TouchActionClusterProps): ReactElement {
  const crouching: boolean = useTouchInputStore((state) => state.crouch);
  const setJump = useTouchInputStore((state) => state.setJump);
  const toggleCrouch = useTouchInputStore((state) => state.toggleCrouch);
  const swimming: boolean = useLocalPlayerSwimStore((state) => state.swimming);

  return (
    <div
      role="group"
      aria-label="Action buttons"
      className={
        "pointer-events-none absolute z-10 grid grid-cols-2 items-end justify-items-end gap-2 " +
        "right-[max(0.75rem,env(safe-area-inset-right))] " +
        "bottom-[max(4rem,calc(env(safe-area-inset-bottom)+4rem))]"
      }
    >
      <TouchActionButton
        label={swimming ? "Dive" : "Crouch"}
        icon={<ChevronsDown />}
        size="sm"
        active={crouching}
        onPress={toggleCrouch}
      />
      <TouchActionButton
        label="Use"
        icon={<Hand />}
        size="md"
        onPress={actions.pressSecondary}
      />
      <TouchActionButton
        label={swimming ? "Swim up" : "Jump"}
        icon={<ArrowBigUp />}
        size="md"
        onPress={(): void => setJump(true)}
        onRelease={(): void => setJump(false)}
      />
      <TouchActionButton
        label="Attack"
        icon={<Swords />}
        size="lg"
        onPress={actions.pressPrimary}
        onRelease={actions.releasePrimary}
      />
    </div>
  );
}
