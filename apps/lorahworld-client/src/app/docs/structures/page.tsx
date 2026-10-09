import "server-only";
import type { ReactElement } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@schemavaults/ui";
import {
  getLootTableDefinition,
  listStructureDefinitions,
  STRUCTURE_GARRISON_CHECK_INTERVAL_SECONDS,
  type IStructureDefinition,
  type LootTableId,
} from "@lorahworld/common/Structures";
import { getMobTypeDefinition } from "@lorahworld/common/Combat";
import { STRUCTURE_MIN_CHUNK_DISTANCE } from "@lorahworld/common/ChunkTerrainGenerator";
import { getBlockTypeDefinition } from "@lorahworld/common/Blocks";
import {
  BLOCK_DROP_TABLES,
  getItemTypeDefinition,
} from "@lorahworld/common/Inventory";
import {
  buildStructureWikiStats,
  countStructureBlocks,
  DocsArticleHeader,
  itemWikiAnchorId,
  listCastleLootTables,
  listLootWikiEntries,
  mobWikiAnchorId,
  structureWikiAnchorId,
  WikiStatList,
  type WikiStat,
} from "@/components/docs";

const STRUCTURES_DESCRIPTION =
  "The goblin camps, wizard totems and abandoned castles the world generator scatters across the land, the guards that appear when you come near, the loot left behind, and what they are built of.";

/** A loot table's items as linked badges, with how often each turns up. */
function LootTableList({ loot_table_id }: { loot_table_id: LootTableId }): ReactElement {
  const table = getLootTableDefinition(loot_table_id);
  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-sm font-medium">{table.display_name}</p>
      <p className="text-xs text-muted-foreground">{table.description}</p>
      <div className="flex flex-row flex-wrap items-center gap-2">
        {listLootWikiEntries(loot_table_id).map(({ item_type_id, label, chance }) => (
          <Link
            key={item_type_id}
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
            <span className="text-muted-foreground">{chance}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}

function StructureWikiEntry({
  definition,
}: {
  definition: IStructureDefinition;
}): ReactElement {
  const stats: WikiStat[] = buildStructureWikiStats(definition);

  return (
    <Card
      id={structureWikiAnchorId(definition.structure_id)}
      className="scroll-mt-4"
    >
      <CardHeader className="flex flex-col gap-1.5 space-y-0">
        <CardTitle className="text-xl">{definition.display_name}</CardTitle>
        <CardDescription>{definition.description}</CardDescription>
        <div className="flex flex-row flex-wrap items-center gap-2">
          {definition.garrison.map(({ mob_type_id, count }) => (
            <Link
              key={mob_type_id}
              href={`/docs/mobs#${mobWikiAnchorId(mob_type_id)}`}
            >
              <Badge variant="default">
                {count}× {getMobTypeDefinition(mob_type_id).display_name}
              </Badge>
            </Link>
          ))}
          <code className="rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">
            {definition.structure_id}
          </code>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <WikiStatList stats={stats} />
        <div className="flex flex-row flex-wrap items-center gap-2">
          {countStructureBlocks(definition).map(({ block_type, count }) => {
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
        {definition.layout === "castle"
          ? listCastleLootTables(definition).map((loot_table_id) => (
              <LootTableList key={loot_table_id} loot_table_id={loot_table_id} />
            ))
          : null}
      </CardContent>
    </Card>
  );
}

export default function DocsStructuresPage(): ReactElement {
  const structures: readonly IStructureDefinition[] = listStructureDefinitions();

  return (
    <article className="flex flex-col gap-6">
      <DocsArticleHeader title="Structures" description={STRUCTURES_DESCRIPTION}>
        <p className="text-sm text-muted-foreground">
          Structures are built by the world generator as it rolls each chunk —
          at most one per chunk, never on the spawn plaza — and are as much a
          part of the landscape as the trees: deterministic in the
          world&rsquo;s seed, persisted with the chunk, and mineable block by
          block. Each one keeps a clearing around itself free of trees and
          undergrowth. Camps and totems sit on one flat chunk; an abandoned
          castle is rolled afresh for every site — the Demon King&rsquo;s
          castle plan, smaller and moatless — and spans several chunks,
          raised on a cobblestone plinth wherever the ground under it is
          level enough.
        </p>
        <p className="text-sm text-muted-foreground">
          They are landmarks, so they are kept well apart: a chunk that rolls
          a structure only builds it if no other chunk within{" "}
          {STRUCTURE_MIN_CHUNK_DISTANCE} chunks rolled one too, and a
          structure keeps its distance from the world spawn as well — the
          starting lands are yours to find your feet in, and finding a camp,
          a totem or a castle means going looking for one.
        </p>
        <p className="text-sm text-muted-foreground">
          A structure stands empty until a living player comes within its
          trigger radius; then (within{" "}
          {STRUCTURE_GARRISON_CHECK_INTERVAL_SECONDS} seconds) its garrison
          appears around it, posted to guard the place — they wander only a
          little way from it, though they will chase you as far as any mob
          does. Guards that despawn while nobody is near are replaced on your
          next visit. Slay them all and the site stays empty for its respawn
          time before a fresh garrison takes up the post. Garrisons ignore the
          world&rsquo;s mob cap and never appear in peaceful or no-mobs
          worlds.
        </p>
        <p className="text-sm text-muted-foreground">
          Nobody guards an abandoned castle. Its loot chests were filled when
          it was generated: right click one to open it and take what you
          like, or break it to spill everything inside. The chests, the
          stairs and the stone are all yours to carry off and build with.
        </p>
      </DocsArticleHeader>

      <section className="flex flex-col gap-4">
        {structures.map((definition: IStructureDefinition) => (
          <StructureWikiEntry
            key={definition.structure_id}
            definition={definition}
          />
        ))}
      </section>
    </article>
  );
}

export const metadata: Metadata = {
  title: "Structures",
  description: STRUCTURES_DESCRIPTION,
};
