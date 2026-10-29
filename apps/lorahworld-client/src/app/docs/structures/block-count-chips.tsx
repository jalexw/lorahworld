import "server-only";
import type { ReactElement } from "react";
import Link from "next/link";
import { getBlockTypeDefinition, type BlockType } from "@lorahworld/common/Blocks";
import { BLOCK_DROP_TABLES, getItemTypeDefinition } from "@lorahworld/common/Inventory";
import { itemWikiAnchorId } from "@/components/docs";

/** What a structure or prefab is built of: a chip per block type, linked to the item it drops. */
export default function BlockCountChips({
  counts,
}: {
  counts: readonly { block_type: BlockType; count: number }[];
}): ReactElement {
  return (
    <div className="flex flex-row flex-wrap items-center gap-2">
      {counts.map(({ block_type, count }) => {
        // Every block drops an item: link the block to its item entry
        const item_type_id = BLOCK_DROP_TABLES[block_type][0]?.item_type_id;
        const label = `${count}× ${getBlockTypeDefinition(block_type).display_name}`;
        return item_type_id ? (
          <Link
            key={block_type}
            href={`/docs/items#${itemWikiAnchorId(item_type_id)}`}
            className="flex flex-row items-center gap-1.5 rounded border px-2 py-1 text-xs hover:bg-muted"
          >
            <img
              src={getItemTypeDefinition(item_type_id).icon_path}
              alt=""
              width={16}
              height={16}
              className="h-4 w-4 [image-rendering:pixelated]"
            />
            {label}
          </Link>
        ) : (
          <span key={block_type} className="rounded border px-2 py-1 text-xs">
            {label}
          </span>
        );
      })}
    </div>
  );
}
