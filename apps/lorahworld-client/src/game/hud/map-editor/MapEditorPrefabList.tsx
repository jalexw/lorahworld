"use client";

import type { ReactElement } from "react";
import { Button, cn } from "@schemavaults/ui";
import { RotateCcw, RotateCw, Shuffle } from "lucide-react";
import { rotateBlockFacing } from "@lorahworld/common/Blocks";
import {
  getPrefabDefinition,
  listPrefabDefinitions,
  type IPrefabDefinition,
} from "@lorahworld/common/Prefabs";
import useMapEditorStore from "@/stores/useMapEditorStore";
import { prefabGhost } from "@/game/map-editor/prefab-ghost";

/** A prefab's size along x, z and up, and its block count, as turned and seeded now. */
function describePrefabSize(prefab: IPrefabDefinition, rotation: 0 | 1 | 2 | 3, seed: number): string {
  const { bounds, count } = prefabGhost(prefab.prefab_id, rotation, seed);
  const width = bounds.max[0] - bounds.min[0] + 1;
  const depth = bounds.max[2] - bounds.min[2] + 1;
  const height = bounds.max[1] - bounds.min[1] + 1;
  return `${width} × ${depth} × ${height} · ${count} blocks`;
}

/**
 * The map editor's prefabs: every pre-made structure it can set down (see
 * `@lorahworld/common/Prefabs`), each with its size as turned now; which
 * way the selected one faces, turned with the buttons or R; and, for one
 * rolled from a seed (a castle), its seed and a button to roll another.
 */
export default function MapEditorPrefabList(): ReactElement {
  const selected = useMapEditorStore((state) => state.prefab_id);
  const rotation = useMapEditorStore((state) => state.rotation);
  const seed = useMapEditorStore((state) => state.seed);
  const { selectPrefab, rotate, reroll } = useMapEditorStore.getState();
  const facing: string = rotateBlockFacing("south", rotation);

  return (
    <div className="flex flex-col gap-3">
      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2" aria-label="Prefabs">
        {listPrefabDefinitions().map((prefab) => (
          <li key={prefab.prefab_id}>
            <button
              type="button"
              aria-pressed={prefab.prefab_id === selected}
              data-prefab-id={prefab.prefab_id}
              onClick={(): void => selectPrefab(prefab.prefab_id)}
              className={cn(
                "pointer-events-auto flex h-full w-full flex-col gap-1 rounded-lg border p-2 text-left hover:cursor-pointer",
                prefab.prefab_id === selected
                  ? "border-yellow-400 bg-yellow-400/10"
                  : "border-border bg-muted/40 hover:border-foreground/50",
              )}
            >
              <span className="text-sm font-semibold">{prefab.display_name}</span>
              <span className="text-[11px] text-muted-foreground">{describePrefabSize(prefab, rotation, seed)}</span>
              <span className="text-xs text-muted-foreground">{prefab.description}</span>
            </button>
          </li>
        ))}
      </ul>
      <div className="flex flex-row flex-wrap items-center gap-2 text-sm">
        <Button size="sm" variant="outline" className="pointer-events-auto" onClick={(): void => rotate(-1)} aria-label="Turn back (Shift+R)">
          <RotateCcw />
        </Button>
        <Button size="sm" variant="outline" className="pointer-events-auto" onClick={(): void => rotate(1)} aria-label="Turn (R)">
          <RotateCw />
        </Button>
        <span>
          Front faces <span className="font-semibold">{facing}</span>
        </span>
        {getPrefabDefinition(selected).seeded && (
          <>
            <span className="ml-auto tabular-nums text-muted-foreground">Seed {seed}</span>
            <Button size="sm" variant="outline" className="pointer-events-auto" onClick={reroll}>
              <Shuffle /> Roll another
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
