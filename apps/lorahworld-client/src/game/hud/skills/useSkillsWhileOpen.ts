"use client";

import { useRef } from "react";
import type { PlayerSkills } from "@lorahworld/common/SkillTrees";
import useSkillsStore from "@/stores/useSkillsStore";

/**
 * The local player's skills, followed only while a dialog that shows them
 * is open. Sprinting trains the stamina tree, and the server sends a whole
 * skills snapshot every couple of seconds of it: a closed dialog
 * re-rendering (and rebuilding its views) for each one is work no one sees.
 * Closed, the dialog keeps the snapshot it last showed — so its closing
 * animation never flashes empty — and catches up the moment it opens.
 */
export default function useSkillsWhileOpen(open: boolean): PlayerSkills {
  const shown = useRef<PlayerSkills | null>(null);
  const skills: PlayerSkills = useSkillsStore((state) =>
    open || shown.current === null ? state.skills : shown.current,
  );
  shown.current = skills;
  return skills;
}
