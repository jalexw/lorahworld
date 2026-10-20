"use client";

import type { ReactElement } from "react";
import { cn } from "@schemavaults/ui";
import type { ISkillNodeView, SkillNodeState } from "@/game/skills/skill-tree-view";

const STATE_CLASSES: Record<SkillNodeState, string> = {
  maxed: "border-amber-400/80 bg-amber-400/10",
  learnable:
    "border-emerald-400/80 bg-emerald-400/10 hover:bg-emerald-400/20 hover:cursor-pointer shadow-[0_0_10px_rgba(52,211,153,0.35)]",
  needs_points: "border-gray-400/50 bg-muted/40",
  locked: "border-gray-500/30 bg-muted/60 opacity-60",
};

const STATE_LABELS: Record<SkillNodeState, string> = {
  maxed: "Mastered",
  learnable: "Click to learn",
  needs_points: "Earn a level to learn",
  locked: "Locked",
};

export interface SkillNodeCardProps {
  node: ISkillNodeView;
  onLearn: (node: ISkillNodeView) => void;
}

/** A learned ability is not "mastered": it is ready to bind to a weapon. */
function stateLabel(node: ISkillNodeView): string {
  if (node.state === "maxed" && node.ability) {
    return "Learned";
  }
  return STATE_LABELS[node.state];
}

/**
 * One skill of a tree in the skills dialog: its name and rank pips, what it
 * does, what the next rank makes it, and — clickable while a point can go
 * in — the way to learn it. An ability skill is badged as one and shows
 * what it teaches (the spell or technique, with its numbers) instead of a
 * next rank.
 */
export default function SkillNodeCard({
  node,
  onLearn,
}: SkillNodeCardProps): ReactElement {
  const { skill, rank, state } = node;
  const learnable: boolean = state === "learnable";
  return (
    <button
      type="button"
      disabled={!learnable}
      onClick={(): void => {
        if (learnable) {
          onLearn(node);
        }
      }}
      aria-label={`${skill.display_name}${node.ability ? " (ability)" : ""}, rank ${rank} of ${skill.max_rank}. ${stateLabel(node)}.`}
      className={cn(
        "relative z-10 flex h-full w-full flex-col gap-1 rounded-lg border p-2 text-left transition-colors",
        "disabled:cursor-default",
        STATE_CLASSES[state],
      )}
    >
      <div className="flex flex-row items-start justify-between gap-2">
        <span className="flex flex-row items-center gap-1.5 text-sm font-semibold leading-tight">
          {node.ability && (
            <img
              src={node.ability.icon_path}
              alt=""
              aria-hidden
              className="h-4 w-4 shrink-0 [image-rendering:pixelated]"
            />
          )}
          {skill.display_name}
        </span>
        <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
          {rank}/{skill.max_rank}
        </span>
      </div>
      {/* One pip per rank */}
      <div aria-hidden className="flex flex-row gap-1">
        {Array.from({ length: skill.max_rank }, (_, index) => (
          <span
            key={index}
            className={cn(
              "h-1.5 flex-1 rounded-full",
              index < rank
                ? state === "maxed"
                  ? "bg-amber-400"
                  : "bg-emerald-400"
                : "bg-white/15",
            )}
          />
        ))}
      </div>
      {(node.ability || node.grimoire) && (
        <span className="flex flex-row flex-wrap items-center gap-1">
          {node.ability && (
            <span className="w-fit rounded-sm bg-sky-500/15 px-1 text-[10px] font-semibold uppercase tracking-wide text-sky-700 dark:text-sky-300">
              Ability
            </span>
          )}
          {node.grimoire && (
            <span
              title={node.grimoire.display_name}
              className={cn(
                "flex w-fit flex-row items-center gap-1 rounded-sm px-1 text-[10px] font-semibold uppercase tracking-wide",
                node.grimoire.carried
                  ? "bg-violet-500/20 text-violet-700 dark:text-violet-200"
                  : "bg-violet-500/10 text-violet-700/80 dark:text-violet-300/80",
              )}
            >
              <img
                src={node.grimoire.icon_path}
                alt=""
                aria-hidden
                className="h-3 w-3 [image-rendering:pixelated]"
              />
              {node.grimoire.carried ? "Grimoire in hand" : "Grimoire"}
            </span>
          )}
        </span>
      )}
      <p className="text-xs leading-snug text-muted-foreground">{skill.description}</p>
      {node.ability && (
        <p className="text-[11px] tabular-nums text-muted-foreground">{node.ability.stats}</p>
      )}
      {node.current_effect && (
        <p className="text-xs font-medium text-foreground">{node.current_effect}</p>
      )}
      {node.next_effect && (
        <p className="text-[11px] text-muted-foreground">
          Next rank: <span className="font-medium text-foreground">{node.next_effect}</span>
        </p>
      )}
      <p
        className={cn(
          "mt-auto text-[11px] font-medium",
          state === "learnable" && "text-emerald-600 dark:text-emerald-300",
          state === "maxed" && "text-amber-600 dark:text-amber-300",
          state === "locked" && "text-red-700 dark:text-red-300",
          state === "needs_points" && "text-muted-foreground",
        )}
      >
        {node.lock_reason ?? stateLabel(node)}
      </p>
    </button>
  );
}
