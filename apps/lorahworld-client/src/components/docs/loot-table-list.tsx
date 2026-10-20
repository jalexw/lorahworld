import type { ReactElement } from "react";
import Link from "next/link";
import { getItemTypeDefinition } from "@lorahworld/common/Inventory";
import {
  getLootTableDefinition,
  type LootTableId,
} from "@lorahworld/common/Structures";
import { itemWikiAnchorId } from "./spell-wiki-links";
import {
  listLootPickWikiEntries,
  listLootWikiEntries,
  lootTableWikiAnchorId,
} from "./loot-wiki-stats";

export interface LootTableListProps {
  loot_table_id: LootTableId;
}

const CHIP_CLASS_NAME =
  "flex flex-row items-center gap-1.5 rounded border px-2 py-1 text-xs hover:bg-muted";

function ItemIcon({ icon_path }: { icon_path: string }): ReactElement {
  return (
    <img
      src={icon_path}
      alt=""
      aria-hidden
      width={16}
      height={16}
      className="h-4 w-4 [image-rendering:pixelated]"
    />
  );
}

/**
 * A loot table's items as linked chips with how often each turns up, then
 * its picks ("A grimoire 35%": one of a kind, whichever), each pick's
 * possible items listed small beneath it. Anchored (`#loot-table-<id>`) so
 * the items and dungeons pages can link to it. Server-safe: plain class
 * strings, no hooks.
 */
export default function LootTableList({ loot_table_id }: LootTableListProps): ReactElement {
  const table = getLootTableDefinition(loot_table_id);
  const picks = listLootPickWikiEntries(loot_table_id);
  return (
    <div id={lootTableWikiAnchorId(loot_table_id)} className="flex scroll-mt-4 flex-col gap-1.5">
      <p className="text-sm font-medium">{table.display_name}</p>
      <p className="text-xs text-muted-foreground">{table.description}</p>
      <div className="flex flex-row flex-wrap items-center gap-2">
        {listLootWikiEntries(loot_table_id).map(({ item_type_id, label, chance }) => (
          <Link
            key={item_type_id}
            href={`/docs/items#${itemWikiAnchorId(item_type_id)}`}
            className={CHIP_CLASS_NAME}
          >
            <ItemIcon icon_path={getItemTypeDefinition(item_type_id).icon_path} />
            {label}
            <span className="text-muted-foreground">{chance}</span>
          </Link>
        ))}
      </div>
      {picks.map((pick) => (
        <div key={pick.label} className="flex flex-col gap-1 rounded border border-dashed p-2">
          <p className="text-xs">
            <span className="font-medium">{pick.label}</span>{" "}
            <span className="text-muted-foreground">
              {pick.chance} — one of {pick.item_type_ids.length}, at random:
            </span>
          </p>
          <div className="flex flex-row flex-wrap items-center gap-1.5">
            {pick.item_type_ids.map((item_type_id) => {
              const item = getItemTypeDefinition(item_type_id);
              return (
                <Link
                  key={item_type_id}
                  href={`/docs/items#${itemWikiAnchorId(item_type_id)}`}
                  title={item.display_name}
                  className={CHIP_CLASS_NAME}
                >
                  <ItemIcon icon_path={item.icon_path} />
                  {item.display_name}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
