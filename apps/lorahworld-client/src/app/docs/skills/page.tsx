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
  SKILL_TREE_CATEGORY_NAMES,
  listSkillTreesInCategory,
  listSkillsInTree,
  skillTreeCategoryIds,
  type SkillDefinition,
  type SkillTreeDefinition,
} from "@lorahworld/common/SkillTrees";
import { describeSkillAbility } from "@lorahworld/common/ItemAbilities";
import {
  buildSkillWikiStats,
  describeSkillTreeLevels,
  DocsArticleHeader,
  FARMING_WIKI_HREF,
  findSkillGrimoireItem,
  itemWikiAnchorId,
  listSkillWikiContents,
  skillTreeCategoryWikiAnchorId,
  skillTreeTrainingWikiLink,
  skillTreeWikiAnchorId,
  skillWikiAnchorId,
  spellWikiAnchorId,
  WikiContentsBackLink,
  WikiContentsCard,
  WikiSection,
  WikiStatList,
} from "@/components/docs";

const SKILLS_DESCRIPTION =
  "Every skill tree, how it levels, and every skill its points can buy — passives that are always on, and abilities you bind to a weapon.";

/** An ability skill's badge: what it teaches, linked to the spell's entry when it is one. */
function SkillAbilityBadge({ skill }: { skill: SkillDefinition }): ReactElement | null {
  if (skill.kind !== "ability") {
    return <Badge variant="outline">Passive</Badge>;
  }
  const summary = describeSkillAbility(skill.ability);
  const badge = (
    <Badge variant="default" className="flex flex-row items-center gap-1">
      <img
        src={summary.icon_path}
        alt=""
        aria-hidden
        className="h-4 w-4 [image-rendering:pixelated]"
      />
      Ability: {summary.display_name}
    </Badge>
  );
  return skill.ability.kind === "spell" ? (
    <Link href={`/docs/spells#${spellWikiAnchorId(skill.ability.spell_id)}`} className="inline-flex">
      {badge}
    </Link>
  ) : (
    badge
  );
}

/** A grimoire skill's badge: the book it is learned from, linked to its item entry. */
function SkillGrimoireBadge({ skill }: { skill: SkillDefinition }): ReactElement | null {
  const grimoire = findSkillGrimoireItem(skill);
  if (!grimoire) {
    return null;
  }
  return (
    <Link href={`/docs/items#${itemWikiAnchorId(grimoire.item_type_id)}`} className="inline-flex">
      <Badge variant="destructive" className="flex flex-row items-center gap-1">
        <img
          src={grimoire.icon_path}
          alt=""
          aria-hidden
          className="h-4 w-4 [image-rendering:pixelated]"
        />
        Needs the {grimoire.display_name}
      </Badge>
    </Link>
  );
}

function SkillWikiEntry({ skill }: { skill: SkillDefinition }): ReactElement {
  return (
    <Card id={skillWikiAnchorId(skill.skill_id)} className="scroll-mt-4">
      <CardHeader className="flex flex-col gap-1.5 space-y-0">
        <CardTitle className="text-lg">{skill.display_name}</CardTitle>
        <CardDescription>{skill.description}</CardDescription>
        <div className="flex flex-row flex-wrap items-center gap-2">
          <SkillAbilityBadge skill={skill} />
          <SkillGrimoireBadge skill={skill} />
          <Badge variant="secondary">Row {skill.tier}</Badge>
          <Badge variant="outline">
            {skill.max_rank} rank{skill.max_rank === 1 ? "" : "s"}
          </Badge>
          <code className="rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">
            {skill.skill_id}
          </code>
        </div>
      </CardHeader>
      <CardContent>
        <WikiStatList stats={buildSkillWikiStats(skill)} />
      </CardContent>
    </Card>
  );
}

function SkillTreeWikiSection({ tree }: { tree: SkillTreeDefinition }): ReactElement {
  const skills: readonly SkillDefinition[] = listSkillsInTree(tree.tree_id);
  const training = skillTreeTrainingWikiLink(tree.tree_id);
  return (
    <section
      id={skillTreeWikiAnchorId(tree.tree_id)}
      className="flex scroll-mt-4 flex-col gap-4"
    >
      <Card>
        <CardHeader className="flex flex-col gap-1.5 space-y-0">
          <div className="flex flex-row flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <CardTitle className="text-xl">{tree.display_name}</CardTitle>
            <WikiContentsBackLink />
          </div>
          <CardDescription>{tree.description}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <WikiStatList stats={describeSkillTreeLevels(tree.tree_id)} />
          {training && (
            <p className="text-sm text-muted-foreground">
              How to train it:{" "}
              <Link href={training.href} className="underline underline-offset-2">
                {training.label}
              </Link>
            </p>
          )}
        </CardContent>
      </Card>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {skills.map((skill) => (
          <SkillWikiEntry key={skill.skill_id} skill={skill} />
        ))}
      </div>
    </section>
  );
}

export default function DocsSkillsPage(): ReactElement {
  return (
    <article className="flex flex-col gap-6">
      <DocsArticleHeader title="Skills" description={SKILLS_DESCRIPTION}>
        <p className="text-sm text-muted-foreground">
          A skill tree is trained by doing its thing — wounding mobs with a
          weapon or a school&apos;s spells, healing players with life magic,
          laying buffs on players with enchantments, sprinting for stamina,
          bringing in{" "}
          <Link href={FARMING_WIKI_HREF} className="underline underline-offset-2">
            harvests
          </Link>{" "}
          for botany — and every level it earns is a point to
          spend on one of its skills, from the skills dialog (K key). The top
          row is open from the first point; each row below waits for enough
          points spent in the tree, and some skills wait on another first.
          Points can be taken back with the dialog&apos;s reset (the
          experience stays), and your progress is saved with your character.
        </p>
        <p className="text-sm text-muted-foreground">
          Most skills are <strong>passive</strong>: always on once learned,
          tuning the tree&apos;s discipline (a school&apos;s passives tune
          only that school&apos;s spells). An <strong>ability</strong> skill
          teaches a new spell or weapon technique instead: learn it, then
          pick up a staff or wand of the school, a sword or a battleaxe in
          the inventory (I) and bind it to one of the weapon&apos;s ability
          slots. A school&apos;s greatest spell can only be learned while its
          grimoire — found in castle treasure and dungeon hoards — is in your
          inventory; the book is not used up. In the field, R
          switches the held weapon between its own ability and the ones bound
          to it. The bindings stay on the weapon — hand a taught staff to a
          friend and they can use whatever of it they have learned too. The{" "}
          <Link href="/docs/items" className="underline underline-offset-2">
            Items
          </Link>{" "}
          page lists the weapons each tree is trained with.
        </p>
      </DocsArticleHeader>
      <WikiContentsCard groups={listSkillWikiContents()} />
      {skillTreeCategoryIds.map((category) => (
        <WikiSection
          key={category}
          anchor_id={skillTreeCategoryWikiAnchorId(category)}
          title={SKILL_TREE_CATEGORY_NAMES[category]}
        >
          <div className="flex flex-col gap-6">
            {listSkillTreesInCategory(category).map((tree) => (
              <SkillTreeWikiSection key={tree.tree_id} tree={tree} />
            ))}
          </div>
        </WikiSection>
      ))}
    </article>
  );
}

export const metadata: Metadata = {
  title: "Skills",
  description: SKILLS_DESCRIPTION,
};
