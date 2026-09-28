"use client";

import type { ReactElement } from "react";
import { getSkillDefinition } from "@lorahworld/common/SkillTrees";
import {
  getSkillNodeCenter,
  type ISkillEdgeView,
} from "@/game/skills/skill-tree-view";

export interface SkillTreeBranchesProps {
  edges: readonly ISkillEdgeView[];
  column_count: number;
  tier_count: number;
}

/**
 * The branches between a tree's skills, drawn behind the grid of nodes:
 * one line from each prerequisite's cell to the skill needing it, lit once
 * the prerequisite's rank is reached.
 */
export default function SkillTreeBranches({
  edges,
  column_count,
  tier_count,
}: SkillTreeBranchesProps): ReactElement {
  return (
    <svg
      aria-hidden
      className="pointer-events-none absolute inset-0 h-full w-full"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
    >
      {edges.map((edge) => {
        const from = getSkillNodeCenter(getSkillDefinition(edge.from), column_count, tier_count);
        const to = getSkillNodeCenter(getSkillDefinition(edge.to), column_count, tier_count);
        return (
          <line
            key={`${edge.from}->${edge.to}`}
            x1={from.x * 100}
            y1={from.y * 100}
            x2={to.x * 100}
            y2={to.y * 100}
            stroke={edge.met ? "rgba(52,211,153,0.8)" : "rgba(156,163,175,0.45)"}
            strokeWidth={edge.met ? 3 : 2}
            strokeDasharray={edge.met ? undefined : "6 5"}
            vectorEffect="non-scaling-stroke"
          />
        );
      })}
    </svg>
  );
}
