import "server-only";
import type { ReactElement } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@schemavaults/ui";
import { listItemTypeDefinitions } from "@lorahworld/common/Inventory";
import {
  listMobTypeDefinitions,
  listSpellDefinitions,
} from "@lorahworld/common/Combat";
import { listTerrainGenerators } from "@lorahworld/common/ChunkTerrainGenerator";
import { listTestWorldTerrainGenerators } from "@lorahworld/common/TestWorlds";
import { listPlayerStatDefinitions } from "@lorahworld/common/PlayerStats";
import { listFarmBlockDefinitions } from "@lorahworld/common/Farming";
import { listStatusEffectDefinitions } from "@lorahworld/common/StatusEffects";
import { listCraftingRecipes } from "@lorahworld/common/Crafting";
import {
  DocsArticleHeader,
  DOCS_TOOL_LINKS,
  listChatCommandWikiEntries,
  listDocsArticleEntries,
  type DocsNavigationEntry,
} from "@/components/docs";

/**
 * How many entries each wiki article documents, keyed by its route. Counted
 * from the shared registries, so an article never advertises a stale number.
 */
function articleEntryCounts(): Record<string, string> {
  const items: number = listItemTypeDefinitions().length;
  const spells: number = listSpellDefinitions().length;
  const stats: number = listPlayerStatDefinitions().length;
  const mobs: number = listMobTypeDefinitions().length;
  // The article documents the test world fixtures too (tagged as test only)
  const generators: number =
    listTerrainGenerators().length + listTestWorldTerrainGenerators().length;
  const commands: number = listChatCommandWikiEntries().length;
  const farmBlocks: number = listFarmBlockDefinitions().length;
  const effects: number = listStatusEffectDefinitions().length;
  const recipes: number = listCraftingRecipes().length;
  return {
    "/docs/items": `${items} ${items === 1 ? "item" : "items"}`,
    "/docs/spells": `${spells} ${spells === 1 ? "spell" : "spells"}`,
    "/docs/effects": `${effects} ${effects === 1 ? "effect" : "effects"}`,
    "/docs/stats": `${stats} ${stats === 1 ? "stat" : "stats"}`,
    "/docs/farming": `${farmBlocks} ${farmBlocks === 1 ? "growing block" : "growing blocks"}`,
    "/docs/crafting": `${recipes} ${recipes === 1 ? "recipe" : "recipes"}`,
    "/docs/mobs": `${mobs} ${mobs === 1 ? "mob" : "mobs"}`,
    "/docs/terrain-generators": `${generators} ${generators === 1 ? "generator" : "generators"}`,
    "/docs/chat-commands": `${commands} ${commands === 1 ? "command" : "commands"}`,
  };
}

/** One navigation entry as a linked card. */
function DocsEntryCard({
  entry,
  count,
}: {
  entry: DocsNavigationEntry;
  count?: string | undefined;
}): ReactElement {
  const Icon = entry.icon;
  return (
    <Link href={entry.href} className="flex">
      <Card className="w-full transition-colors hover:border-foreground/30 hover:bg-muted/40">
        <CardHeader>
          <CardTitle className="flex flex-row items-center gap-2 text-lg">
            <Icon className="h-5 w-5 shrink-0" aria-hidden />
            {entry.label}
            {count && (
              <span className="ml-auto text-sm font-normal text-muted-foreground">
                {count}
              </span>
            )}
          </CardTitle>
          <CardDescription>{entry.description}</CardDescription>
        </CardHeader>
      </Card>
    </Link>
  );
}

export default function DocsIndexPage(): ReactElement {
  const counts: Record<string, string> = articleEntryCounts();

  return (
    <article className="flex flex-col gap-6">
      <DocsArticleHeader
        title="Lorahworld Wiki"
        description="Field notes on the things you can carry, cast and fight in Lorahworld — and the ground it all stands on."
      />

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {listDocsArticleEntries().map((entry: DocsNavigationEntry) => (
          <DocsEntryCard
            key={entry.href}
            entry={entry}
            count={counts[entry.href]}
          />
        ))}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">Try it yourself</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {DOCS_TOOL_LINKS.map((entry: DocsNavigationEntry) => (
            <DocsEntryCard key={entry.href} entry={entry} />
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">Where these numbers come from</h2>
        <p className="text-sm text-muted-foreground">
          Nothing here is written by hand twice. Every entry is rendered from
          the same registries the game itself runs on — the item types and
          their use actions, the spell definitions and the status effects they
          lay, the mob types, the farm blocks, the loot tables, the terrain
          generators, and the shared combat tuning
          constants — so the wiki
          changes when the game does, and the stats you read are the ones the
          server simulates. The mobs even pose for their portraits in the
          models the game draws them with.
        </p>
      </section>
    </article>
  );
}

export const metadata: Metadata = {
  title: "Overview",
};
