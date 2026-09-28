"use client";

import type { ReactElement } from "react";
import type { ISkillNodeView, ISkillTreeView } from "@/game/skills/skill-tree-view";
import SkillNodeCard from "./SkillNodeCard";
import SkillTreeBranches from "./SkillTreeBranches";

export interface SkillTreePanelProps {
  view: ISkillTreeView;
  onLearn: (node: ISkillNodeView) => void;
}

/**
 * One skill tree: its level and experience bar, the points waiting to be
 * spent, how the tree is trained, and its skills laid out on their grid
 * (row by row, the branches between them drawn behind).
 */
export default function SkillTreePanel({
  view,
  onLearn,
}: SkillTreePanelProps): ReactElement {
  const { tree, level } = view;
  const maxed: boolean = level.level >= level.max_level;
  return (
    <section aria-label={`${tree.display_name} skill tree`} className="flex flex-col gap-3">
      <header className="flex flex-col gap-2 rounded-lg border bg-muted/30 p-3">
        <div className="flex flex-row flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-base font-semibold">
            {tree.display_name}{" "}
            <span className="text-sm font-normal text-muted-foreground">
              Level {level.level} / {level.max_level}
            </span>
          </h3>
          <span
            className={
              view.points_available > 0
                ? "rounded-full bg-emerald-500/20 px-2 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300"
                : "text-xs text-muted-foreground"
            }
          >
            {view.points_available} point{view.points_available === 1 ? "" : "s"} to spend
          </span>
        </div>
        <div
          role="progressbar"
          aria-label={`${tree.display_name} experience`}
          aria-valuemin={0}
          aria-valuemax={maxed ? 1 : level.experience_for_next_level}
          aria-valuenow={maxed ? 1 : Math.floor(level.experience_into_level)}
          className="h-2 w-full overflow-hidden rounded-full border border-gray-400/50 bg-black/40"
        >
          <div
            className="h-full rounded-full bg-amber-400 transition-[width] duration-300"
            style={{ width: `${level.fraction * 100}%` }}
          />
        </div>
        <p className="text-xs text-muted-foreground">
          {maxed
            ? "Every level earned."
            : `${Math.floor(level.experience_into_level)} / ${level.experience_for_next_level} experience to level ${level.level + 1}.`}{" "}
          {tree.experience_source}
        </p>
      </header>

      <div
        className="relative grid gap-3"
        style={{
          gridTemplateColumns: `repeat(${tree.column_count}, minmax(0, 1fr))`,
          gridTemplateRows: `repeat(${view.tier_count}, minmax(0, auto))`,
        }}
      >
        <SkillTreeBranches
          edges={view.edges}
          column_count={tree.column_count}
          tier_count={view.tier_count}
        />
        {view.nodes.map((node) => (
          // An opaque backing under each (partly see-through) card keeps the
          // branches from showing through it
          <div
            key={node.skill.skill_id}
            className="relative z-10 rounded-lg bg-background"
            style={{ gridColumn: node.skill.column + 1, gridRow: node.skill.tier }}
          >
            <SkillNodeCard node={node} onLearn={onLearn} />
          </div>
        ))}
      </div>
    </section>
  );
}
