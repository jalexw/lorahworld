import "server-only";
import type { ReactElement } from "react";
import Link from "next/link";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@schemavaults/ui";
import type { SpellDefinition } from "@lorahworld/common/Combat";
import type { ItemTypeDefinition } from "@lorahworld/common/Inventory";
import { getStatusEffectDefinition } from "@lorahworld/common/StatusEffects";
import {
  getPlayerStatDefinition,
  type PlayerStatDefinition,
} from "@lorahworld/common/PlayerStats";
import {
  buildSpellWikiStats,
  describeSpellEffect,
  findSkillTeachingSpell,
  findSpellGrimoire,
  itemWikiAnchorId,
  listItemTypesCastingSpell,
  listSpellStatusGrants,
  playerStatWikiAnchorId,
  skillWikiAnchorId,
  spellWikiAnchorId,
  statusEffectWikiHref,
  WikiLinkChip,
  WikiLinkRow,
  WikiStatList,
  type WikiStat,
} from "@/components/docs";

/**
 * One spell's entry on the spells page: its icon and badges (what it does,
 * the stat that governs it, the skill that teaches it, the grimoire that
 * skill is learned from), its stats, the effects it lays (linked to the
 * status effects page) and the items that cast it or hold it.
 */
export default function SpellWikiEntry({ spell }: { spell: SpellDefinition }): ReactElement {
  const stats: WikiStat[] = buildSpellWikiStats(spell);
  const casters: ItemTypeDefinition[] = listItemTypesCastingSpell(
    spell.spell_id,
  );
  const governingStat: PlayerStatDefinition = getPlayerStatDefinition(
    spell.governing_stat,
  );
  const teacher = findSkillTeachingSpell(spell.spell_id);
  const grimoire: ItemTypeDefinition | null = findSpellGrimoire(spell.spell_id);
  const grants = listSpellStatusGrants(spell);

  return (
    <Card id={spellWikiAnchorId(spell.spell_id)} className="scroll-mt-4">
      <CardHeader className="flex flex-row items-start gap-4 space-y-0">
        <img
          src={spell.icon_path}
          alt=""
          aria-hidden
          className="h-16 w-16 shrink-0 select-none rounded-md border bg-black/20 object-contain p-1.5 [image-rendering:pixelated]"
        />
        <div className="flex min-w-0 flex-col gap-1.5">
          <CardTitle className="text-xl">{spell.display_name}</CardTitle>
          <CardDescription>{spell.description}</CardDescription>
          <div className="flex flex-row flex-wrap items-center gap-2">
            <Badge variant="default">{spell.mana_cost} mana</Badge>
            <Badge variant="outline">{describeSpellEffect(spell)}</Badge>
            <Link
              href={`/docs/stats#${playerStatWikiAnchorId(spell.governing_stat)}`}
              className="inline-flex"
            >
              <Badge variant="secondary">{governingStat.display_name}</Badge>
            </Link>
            {teacher && (
              <Link
                href={`/docs/skills#${skillWikiAnchorId(teacher.skill_id)}`}
                className="inline-flex"
              >
                <Badge variant="outline">Taught by {teacher.display_name}</Badge>
              </Link>
            )}
            {grimoire && (
              <Link
                href={`/docs/items#${itemWikiAnchorId(grimoire.item_type_id)}`}
                className="inline-flex"
              >
                <Badge variant="destructive" className="flex flex-row items-center gap-1">
                  <img
                    src={grimoire.icon_path}
                    alt=""
                    aria-hidden
                    className="h-4 w-4 [image-rendering:pixelated]"
                  />
                  Learned from the {grimoire.display_name}
                </Badge>
              </Link>
            )}
            <code className="rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">
              {spell.spell_id}
            </code>
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <WikiStatList stats={stats} />
        {grants.length > 0 && (
          <WikiLinkRow label="Lays:">
            {grants.map((grant) => {
              const effect = getStatusEffectDefinition(grant.effect_id);
              return (
                <WikiLinkChip
                  key={grant.effect_id}
                  href={statusEffectWikiHref(grant.effect_id)}
                  label={effect.display_name}
                  iconPath={effect.icon_path}
                />
              );
            })}
          </WikiLinkRow>
        )}
        <div className="flex flex-row flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <span>{teacher ? "Bind it to:" : "Cast with:"}</span>
          {casters.length > 0 ? (
            casters.map((item: ItemTypeDefinition) => (
              <Link
                key={item.item_type_id}
                href={`/docs/items#${itemWikiAnchorId(item.item_type_id)}`}
                className="flex flex-row items-center gap-1.5 rounded-md border px-2 py-1 transition-colors hover:bg-muted/60"
              >
                <img
                  src={item.icon_path}
                  alt=""
                  aria-hidden
                  className="h-5 w-5 select-none object-contain [image-rendering:pixelated]"
                />
                <span className="font-medium text-foreground">
                  {item.display_name}
                </span>
              </Link>
            ))
          ) : (
            <span>no item casts this spell yet.</span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
