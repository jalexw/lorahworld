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
import { listRecipesMaking, listRecipesUsing } from "@lorahworld/common/Crafting";
import { getPotionDefinition } from "@lorahworld/common/Potions";
import { getStatusEffectDefinition } from "@lorahworld/common/StatusEffects";
import {
  HOTBAR_SLOT_COUNT,
  INVENTORY_CAPACITY,
  type ItemTypeDefinition,
} from "@lorahworld/common/Inventory";
import {
  buildItemWikiStats,
  CRAFTING_WIKI_HREF,
  craftingRecipeWikiLink,
  describeItemUseAction,
  DocsArticleHeader,
  FARMING_WIKI_HREF,
  itemContentsLink,
  itemWikiAnchorId,
  listFarmingLinksForItem,
  listItemWikiSections,
  listGrimoireWikiLinks,
  listLootTablesHoldingItem,
  lootTableWikiHref,
  potionWikiHref,
  spellWikiAnchorId,
  statusEffectWikiHref,
  WikiContentsCard,
  wikiContentsGroup,
  WikiLinkChip,
  WikiLinkRow,
  WikiSection,
  WikiStatList,
  type IWikiLink,
  type IWikiSection,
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
  // Every spell the item casts: the left-click spell and, for a focus that
  // carries one, the right-click spell
  const spells: SpellDefinition[] =
    use_action?.kind === "spell"
      ? [
          getSpellDefinition(use_action.spell_id),
          ...(use_action.secondary_spell_id !== undefined
            ? [getSpellDefinition(use_action.secondary_spell_id)]
            : []),
        ]
      : [];
  const farming: IWikiLink[] = listFarmingLinksForItem(definition);
  const teaches: IWikiLink[] = listGrimoireWikiLinks(definition);
  const chests = listLootTablesHoldingItem(definition.item_type_id);
  const craftedFrom: IWikiLink[] = listRecipesMaking(definition.item_type_id).map(
    craftingRecipeWikiLink,
  );
  const usedIn: IWikiLink[] = listRecipesUsing(definition.item_type_id).map(craftingRecipeWikiLink);
  const potion = use_action?.kind === "drink" ? getPotionDefinition(use_action.potion_id) : null;
  const potionLinks: IWikiLink[] = potion
    ? [
        { href: potionWikiHref(potion.potion_id), label: potion.display_name, icon_path: definition.icon_path },
        ...potion.effects.map((grant) => {
          const effect = getStatusEffectDefinition(grant.effect_id);
          return {
            href: statusEffectWikiHref(grant.effect_id),
            label: effect.display_name,
            icon_path: effect.icon_path,
          };
        }),
      ]
    : [];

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
            <Badge variant={use_action || definition.held_light ? "default" : "secondary"}>
              {describeItemUseAction(use_action, definition.held_light)}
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
        {spells.length > 0 && (
          <WikiLinkRow label="Casting is aimed with the camera. For what each spell does, read its entry:">
            {spells.map((spell: SpellDefinition) => (
              <WikiLinkChip
                key={spell.spell_id}
                href={`/docs/spells#${spellWikiAnchorId(spell.spell_id)}`}
                label={spell.display_name}
                iconPath={spell.icon_path}
              />
            ))}
          </WikiLinkRow>
        )}
        {teaches.length > 0 && (
          <WikiLinkRow label="Teaches:">
            {teaches.map((link: IWikiLink) => (
              <WikiLinkChip
                key={link.href}
                href={link.href}
                label={link.label}
                iconPath={link.icon_path}
              />
            ))}
          </WikiLinkRow>
        )}
        {potionLinks.length > 0 && (
          <WikiLinkRow label="Drinking it:">
            {potionLinks.map((link: IWikiLink) => (
              <WikiLinkChip
                key={link.href}
                href={link.href}
                label={link.label}
                iconPath={link.icon_path}
              />
            ))}
          </WikiLinkRow>
        )}
        {craftedFrom.length > 0 && (
          <WikiLinkRow label="Crafted from:">
            {craftedFrom.map((link: IWikiLink) => (
              <WikiLinkChip
                key={link.href}
                href={link.href}
                label={link.label}
                iconPath={link.icon_path}
              />
            ))}
          </WikiLinkRow>
        )}
        {usedIn.length > 0 && (
          <WikiLinkRow label="Used in:">
            {usedIn.map((link: IWikiLink) => (
              <WikiLinkChip
                key={link.href}
                href={link.href}
                label={link.label}
                iconPath={link.icon_path}
              />
            ))}
          </WikiLinkRow>
        )}
        {chests.length > 0 && (
          <WikiLinkRow label="Found in:">
            {chests.map((chest) => (
              <WikiLinkChip
                key={chest.loot_table_id}
                href={lootTableWikiHref(chest.loot_table_id)}
                label={chest.display_name}
              />
            ))}
          </WikiLinkRow>
        )}
        {farming.length > 0 && (
          <WikiLinkRow label="On the farming page:">
            {farming.map((link: IWikiLink) => (
              <WikiLinkChip key={link.href} href={link.href} label={link.label} />
            ))}
          </WikiLinkRow>
        )}
      </CardContent>
    </Card>
  );
}

export default function DocsItemsPage(): ReactElement {
  const sections: IWikiSection<ItemTypeDefinition>[] = listItemWikiSections();

  return (
    <article className="flex flex-col gap-6">
      <DocsArticleHeader title="Items" description={ITEMS_DESCRIPTION}>
        <p className="text-sm text-muted-foreground">
          Everyone spawns with empty pockets — items come from the world.
          Breaking a block drops it on the ground, Minecraft-style, and
          walking over a drop picks it up. An inventory holds{" "}
          {INVENTORY_CAPACITY} slots: the first {HOTBAR_SLOT_COUNT} are the
          hotbar, equipped with the number keys{" "}
          <kbd className="rounded border px-1 text-xs">1</kbd>–
          <kbd className="rounded border px-1 text-xs">9</kbd> and{" "}
          <kbd className="rounded border px-1 text-xs">0</kbd> or by clicking;
          the rest is the backpack, opened with{" "}
          <kbd className="rounded border px-1 text-xs">I</kbd>, where stacks
          are rearranged by clicking one slot and then another.{" "}
          <kbd className="rounded border px-1 text-xs">Q</kbd> throws one of
          the held item away. Your character holds the equipped item, and
          clicking while the pointer is locked uses it: left click attacks
          (swinging a weapon, casting a spell, or — with anything else in
          hand, an empty hand included — breaking the block the crosshair
          points at) and right click &ldquo;uses&rdquo; it: placing the held
          block onto the block grid (taking one from the stack), eating the
          held food, drinking the held potion, casting a staff&rsquo;s or wand&rsquo;s second spell if
          it has one, tilling the ground with a hoe, sowing seeds on tilled
          soil or opening a grimoire on the skill it teaches. Right
          clicking a ripe crop or a full bee hive harvests it whatever you
          hold — see{" "}
          <Link href={FARMING_WIKI_HREF} className="underline underline-offset-2">
            Farming
          </Link>
          . Much of what you carry can be crafted into something new — tools,
          building stone, crafting stations and potions; see{" "}
          <Link href={CRAFTING_WIKI_HREF} className="underline underline-offset-2">
            Crafting
          </Link>
          . Some things are only found in loot chests — the treasure of an
          abandoned castle, or the hoard a cleared dungeon leaves by its way
          out — where the wands and the grimoires turn up.
        </p>
      </DocsArticleHeader>

      <WikiContentsCard
        groups={sections.map((section) => wikiContentsGroup(section, itemContentsLink))}
      />

      {sections.map((section) => (
        <WikiSection key={section.anchor_id} anchor_id={section.anchor_id} title={section.title}>
          {section.entries.map((definition: ItemTypeDefinition) => (
            <ItemWikiEntry key={definition.item_type_id} definition={definition} />
          ))}
        </WikiSection>
      ))}
    </article>
  );
}

export const metadata: Metadata = {
  title: "Items",
  description: ITEMS_DESCRIPTION,
};
