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
  getSpellDefinition,
  type SpellDefinition,
} from "@lorahworld/common/Combat";
import {
  INVENTORY_CAPACITY,
  listItemTypeDefinitions,
  type ItemTypeDefinition,
} from "@lorahworld/common/Inventory";
import {
  buildItemWikiStats,
  describeItemUseAction,
  DocsArticleHeader,
  itemWikiAnchorId,
  spellWikiAnchorId,
  WikiStatList,
  type WikiStat,
} from "@/components/docs";

const ITEMS_DESCRIPTION =
  "Every item type that can sit in a hotbar slot, what it does when you use it, and the numbers behind it.";

function ItemWikiEntry({
  definition,
}: {
  definition: ItemTypeDefinition;
}): ReactElement {
  const stats: WikiStat[] = buildItemWikiStats(definition);
  const use_action = definition.use_action;
  const spell: SpellDefinition | undefined =
    use_action?.kind === "spell"
      ? getSpellDefinition(use_action.spell_id)
      : undefined;

  return (
    <Card id={itemWikiAnchorId(definition.item_type_id)} className="scroll-mt-4">
      <CardHeader className="flex flex-row items-start gap-4 space-y-0">
        <img
          src={definition.icon_path}
          alt=""
          aria-hidden
          className="h-16 w-16 shrink-0 select-none rounded-md border bg-black/20 object-contain p-1.5 [image-rendering:pixelated]"
        />
        <div className="flex min-w-0 flex-col gap-1.5">
          <CardTitle className="text-xl">{definition.display_name}</CardTitle>
          <CardDescription>{definition.description}</CardDescription>
          <div className="flex flex-row flex-wrap items-center gap-2">
            <Badge variant={use_action ? "default" : "secondary"}>
              {describeItemUseAction(use_action)}
            </Badge>
            <code className="rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">
              {definition.item_type_id}
            </code>
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {stats.length > 0 ? (
          <WikiStatList stats={stats} />
        ) : (
          <p className="text-sm text-muted-foreground">
            Nothing happens when this item is used.
          </p>
        )}
        {spell && (
          <div className="flex flex-row flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <span>
              Casting is aimed with the camera. For how its projectile flies,
              read the spell&rsquo;s entry:
            </span>
            <Link
              href={`/docs/spells#${spellWikiAnchorId(spell.spell_id)}`}
              className="flex flex-row items-center gap-1.5 rounded-md border px-2 py-1 transition-colors hover:bg-muted/60"
            >
              <img
                src={spell.icon_path}
                alt=""
                aria-hidden
                className="h-5 w-5 select-none object-contain [image-rendering:pixelated]"
              />
              <span className="font-medium text-foreground">
                {spell.display_name}
              </span>
            </Link>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function DocsItemsPage(): ReactElement {
  const items: ItemTypeDefinition[] = listItemTypeDefinitions();

  return (
    <article className="flex flex-col gap-6">
      <DocsArticleHeader title="Items" description={ITEMS_DESCRIPTION}>
        <p className="text-sm text-muted-foreground">
          An inventory holds {INVENTORY_CAPACITY} slots, and the whole thing is
          the hotbar for now: equip a slot with the number keys{" "}
          <kbd className="rounded border px-1 text-xs">1</kbd>–
          <kbd className="rounded border px-1 text-xs">9</kbd> and{" "}
          <kbd className="rounded border px-1 text-xs">0</kbd>, or by clicking
          it. Your character holds the equipped item, and left clicking while
          the pointer is locked uses it; with a block item equipped that means
          placing the block where the crosshair points, and right clicking
          breaks the aimed-at block whatever you hold. Everyone currently
          starts with a Tree Stick, a Fire Staff, and one of every buildable
          block.
        </p>
      </DocsArticleHeader>

      <section className="flex flex-col gap-4">
        {items.map((definition: ItemTypeDefinition) => (
          <ItemWikiEntry key={definition.item_type_id} definition={definition} />
        ))}
      </section>
    </article>
  );
}

export const metadata: Metadata = {
  title: "Items",
  description: ITEMS_DESCRIPTION,
};
