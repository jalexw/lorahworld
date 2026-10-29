"use client";

import { useMemo, useState, type ReactElement } from "react";
import { Input, cn } from "@schemavaults/ui";
import type { BlockType } from "@lorahworld/common/Blocks";
import useMapEditorStore from "@/stores/useMapEditorStore";
import {
  buildPaletteGroups,
  paletteBlockMatches,
  type IPaletteBlockView,
  type IPaletteGroupView,
} from "@/game/map-editor/palette-view";

function PaletteBlockButton({
  block,
  selected,
  onSelect,
}: {
  block: IPaletteBlockView;
  selected: boolean;
  onSelect: (block_type: BlockType) => void;
}): ReactElement {
  return (
    <button
      type="button"
      title={block.display_name}
      aria-label={block.display_name}
      aria-pressed={selected}
      data-block-type={block.block_type}
      onClick={(): void => onSelect(block.block_type)}
      className={cn(
        "pointer-events-auto flex h-12 w-12 items-center justify-center rounded-md border-2 bg-black/40 hover:cursor-pointer",
        selected ? "border-yellow-400 bg-black/60" : "border-border hover:border-foreground/60",
      )}
    >
      {block.icon_path ? (
        <img
          src={block.icon_path}
          alt=""
          aria-hidden
          className="h-8 w-8 select-none object-contain [image-rendering:pixelated]"
        />
      ) : (
        <span aria-hidden className="h-7 w-7 rounded-sm" style={{ backgroundColor: block.color }} />
      )}
    </button>
  );
}

/**
 * The map editor's block palette: every block it may place, grouped by
 * material, with a search over their names. A click takes the block up
 * (and the blocks tool with it); a right click in the world places it.
 */
export default function MapEditorPalette(): ReactElement {
  const groups: IPaletteGroupView[] = useMemo(() => buildPaletteGroups(), []);
  const selected = useMapEditorStore((state) => state.block_type);
  const selectBlock = useMapEditorStore((state) => state.selectBlock);
  const [query, setQuery] = useState<string>("");
  const shown = groups
    .map((group) => ({ ...group, blocks: group.blocks.filter((block) => paletteBlockMatches(block, query)) }))
    .filter((group) => group.blocks.length > 0);
  const selectedName: string =
    groups.flatMap((group) => group.blocks).find((block) => block.block_type === selected)?.display_name ?? selected;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-row items-center gap-2">
        <Input
          type="search"
          placeholder="Search blocks…"
          aria-label="Search blocks"
          value={query}
          onChange={(event): void => setQuery(event.target.value)}
          className="pointer-events-auto max-w-xs"
        />
        <span className="text-sm text-muted-foreground">
          In hand: <span className="font-semibold text-foreground">{selectedName}</span>
        </span>
      </div>
      {shown.map((group) => (
        <section key={group.material} aria-label={group.label} className="flex flex-col gap-1.5">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{group.label}</h3>
          <div className="flex flex-row flex-wrap gap-1.5">
            {group.blocks.map((block) => (
              <PaletteBlockButton
                key={block.block_type}
                block={block}
                selected={block.block_type === selected}
                onSelect={selectBlock}
              />
            ))}
          </div>
        </section>
      ))}
      {shown.length === 0 && <p className="text-sm text-muted-foreground">No block matches “{query}”.</p>}
    </div>
  );
}
