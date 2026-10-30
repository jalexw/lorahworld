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
  listStatusEffectsFor,
  type StatusEffectDefinition,
  type StatusEffectTarget,
} from "@lorahworld/common/StatusEffects";
import {
  listSkillTreeDefinitions,
  SKILL_EXPERIENCE_PER_ENCHANTMENT_SECOND,
} from "@lorahworld/common/SkillTrees";
import { listPotionsLayingEffect } from "@lorahworld/common/Potions";
import { getItemTypeDefinition } from "@lorahworld/common/Inventory";
import {
  buildStatusEffectWikiStats,
  CRAFTING_POTIONS_WIKI_ANCHOR,
  CRAFTING_WIKI_HREF,
  DocsArticleHeader,
  formatNumber,
  inPageWikiHref,
  listSpellsLayingStatusEffect,
  potionWikiHref,
  skillTreeWikiAnchorId,
  spellWikiAnchorId,
  STATUS_EFFECT_TARGET_LABELS,
  statusEffectWikiAnchorId,
  WikiContentsCard,
  wikiContentsGroup,
  WikiLinkChip,
  WikiLinkRow,
  WikiSection,
  wikiSectionAnchorId,
  WikiStatList,
  type IWikiLink,
  type IWikiSection,
} from "@/components/docs";

const EFFECTS_DESCRIPTION =
  "Every timed buff a spell or potion lays on players and every debuff a spell lays on mobs: what each does while it lasts, how strong it is, and which spells and potions lay it.";

const SECTION_TITLES: Record<StatusEffectTarget, string> = {
  player: "Buffs — on players",
  mob: "Debuffs — on mobs",
};

function StatusEffectWikiEntry({
  definition,
}: {
  definition: StatusEffectDefinition;
}): ReactElement {
  const spells = listSpellsLayingStatusEffect(definition.effect_id);
  const potions = listPotionsLayingEffect(definition.effect_id);
  return (
    <Card id={statusEffectWikiAnchorId(definition.effect_id)} className="scroll-mt-4">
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
            <Badge variant={definition.target === "player" ? "default" : "destructive"}>
              {STATUS_EFFECT_TARGET_LABELS[definition.target]}
            </Badge>
            {definition.magnitude && (
              <Badge variant="outline">{definition.magnitude.label}</Badge>
            )}
            <code className="rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">
              {definition.effect_id}
            </code>
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <WikiStatList stats={buildStatusEffectWikiStats(definition)} />
        {spells.length > 0 && (
          <WikiLinkRow label="Laid by:">
            {spells.map((spell) => (
              <WikiLinkChip
                key={spell.spell_id}
                href={`/docs/spells#${spellWikiAnchorId(spell.spell_id)}`}
                label={spell.display_name}
                iconPath={spell.icon_path}
              />
            ))}
          </WikiLinkRow>
        )}
        {potions.length > 0 && (
          <WikiLinkRow label="Brewed into:">
            {potions.map((potion) => (
              <WikiLinkChip
                key={potion.potion_id}
                href={potionWikiHref(potion.potion_id)}
                label={potion.display_name}
                iconPath={getItemTypeDefinition(potion.item_type_id).icon_path}
              />
            ))}
          </WikiLinkRow>
        )}
      </CardContent>
    </Card>
  );
}

/** The page's two sections: the buffs on players, then the debuffs on mobs. */
function listStatusEffectWikiSections(): IWikiSection<StatusEffectDefinition>[] {
  return (["player", "mob"] as const).map((target: StatusEffectTarget) => ({
    anchor_id: wikiSectionAnchorId("effects-on", target),
    title: SECTION_TITLES[target],
    entries: listStatusEffectsFor(target),
  }));
}

function statusEffectContentsLink(definition: StatusEffectDefinition): IWikiLink {
  return {
    href: inPageWikiHref(statusEffectWikiAnchorId(definition.effect_id)),
    label: definition.display_name,
    icon_path: definition.icon_path,
  };
}

export default function DocsStatusEffectsPage(): ReactElement {
  const sections = listStatusEffectWikiSections();
  // The trees trained by nothing but laying buffs on players
  const enchantingTrees = listSkillTreeDefinitions().filter(
    (tree) => tree.training === "player_enchanting",
  );
  return (
    <article className="flex flex-col gap-6">
      <DocsArticleHeader title="Status Effects" description={EFFECTS_DESCRIPTION}>
        <p className="text-sm text-muted-foreground">
          A status effect is a timed condition a spell lays: a buff on players
          — the caster alone, everyone round them, or the ally an orb reaches —
          or a debuff on the mobs a spell strikes. Each lasts as long as its
          spell says, stretched by the caster&apos;s skills and by the magic
          stat that governs the spell; laying one again while it lasts
          refreshes it, the later end and the stronger effect winning. Your own
          buffs show beside your health and mana with the seconds they have
          left — a barrier also shows how much more it can soak up — and
          blink as they run out. Death ends them all.
        </p>
        <p className="text-sm text-muted-foreground">
          Laying buffs trains the spell&apos;s school:{" "}
          {formatNumber(SKILL_EXPERIENCE_PER_ENCHANTMENT_SECOND)} experience
          for every second of effect laid on a player, summed over everyone a
          cast reaches
          {enchantingTrees.map((tree, index) => (
            <span key={tree.tree_id}>
              {index === 0 ? " — the only thing that trains " : " and "}
              <Link
                href={`/docs/skills#${skillTreeWikiAnchorId(tree.tree_id)}`}
                className="underline underline-offset-2"
              >
                {tree.display_name}
              </Link>
            </span>
          ))}
          . Every spell that lays an effect lists it on the{" "}
          <Link href="/docs/spells" className="underline underline-offset-2">
            Spells
          </Link>{" "}
          page.
        </p>
        <p className="text-sm text-muted-foreground">
          Many buffs also come in a flask: a potion lays its effect on
          whoever drinks it, for as long as the potion says — stretched by
          the drinker&apos;s alchemy skills rather than a caster&apos;s —
          and drinking another while it lasts refreshes it. Each potion is
          brewed at an alchemy table; see{" "}
          <Link
            href={`${CRAFTING_WIKI_HREF}#${CRAFTING_POTIONS_WIKI_ANCHOR}`}
            className="underline underline-offset-2"
          >
            Potions
          </Link>
          .
        </p>
      </DocsArticleHeader>

      <WikiContentsCard
        groups={sections.map((section) => wikiContentsGroup(section, statusEffectContentsLink))}
      />

      {sections.map((section) => (
        <WikiSection key={section.anchor_id} anchor_id={section.anchor_id} title={section.title}>
          {section.entries.map((definition) => (
            <StatusEffectWikiEntry key={definition.effect_id} definition={definition} />
          ))}
        </WikiSection>
      ))}
    </article>
  );
}

export const metadata: Metadata = {
  title: "Status Effects",
  description: EFFECTS_DESCRIPTION,
};
