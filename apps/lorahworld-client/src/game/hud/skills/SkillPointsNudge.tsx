"use client";

import type { ReactNode } from "react";
import useSkillsStore from "@/stores/useSkillsStore";
import useSkillsOpenStore from "@/stores/useSkillsOpenStore";
import { countUnspentSkillPoints } from "@/game/skills/skill-level-ups";

/**
 * A quiet reminder at the top of the screen while skill points are waiting
 * to be spent (hidden while the skills dialog is open).
 */
export default function SkillPointsNudge(): ReactNode {
  const unspent: number = useSkillsStore((state) => countUnspentSkillPoints(state.skills));
  const open: boolean = useSkillsOpenStore((state) => state.open);
  if (unspent <= 0 || open) {
    return null;
  }
  return (
    <div className="pointer-events-none absolute left-1/2 top-3 -translate-x-1/2 select-none rounded-full border border-emerald-400/60 bg-black/50 px-3 py-1 text-xs font-medium text-emerald-200 shadow">
      {unspent} skill point{unspent === 1 ? "" : "s"} to spend — press K
    </div>
  );
}
