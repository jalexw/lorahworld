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
  listSkillTreeDefinitions,
  listSkillsInTree,
  type SkillDefinition,
  type SkillTreeDefinition,
} from "@lorahworld/common/SkillTrees";
import {
  buildSkillWikiStats,
  describeSkillTreeLevels,
  DocsArticleHeader,
  skillTreeWikiAnchorId,
  skillWikiAnchorId,
  WikiStatList,
} from "@/components/docs";

const SKILLS_DESCRIPTION =
  "Every skill tree, how it levels, and every skill its points can buy.";

function SkillWikiEntry({ skill }: { skill: SkillDefinition }): ReactElement {
  return (
    <Card id={skillWikiAnchorId(skill.skill_id)} className="scroll-mt-4">
      <CardHeader className="flex flex-col gap-1.5 space-y-0">
        <CardTitle className="text-lg">{skill.display_name}</CardTitle>
        <CardDescription>{skill.description}</CardDescription>
        <div className="flex flex-row flex-wrap items-center gap-2">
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
  return (
    <section
      id={skillTreeWikiAnchorId(tree.tree_id)}
      className="flex scroll-mt-4 flex-col gap-4"
    >
      <Card>
        <CardHeader className="flex flex-col gap-1.5 space-y-0">
          <CardTitle className="text-xl">{tree.display_name}</CardTitle>
          <CardDescription>{tree.description}</CardDescription>
        </CardHeader>
        <CardContent>
          <WikiStatList stats={describeSkillTreeLevels(tree.tree_id)} />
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
          A skill tree is trained by doing its thing: every level it earns is
          a point to spend on one of its skills, from the skills dialog (K
          key). The top row is open from the first point; each row below
          waits for enough points spent in the tree, and some skills wait on
          another first. Points can be taken back with the dialog's reset
          (the experience stays), and your progress is saved with your
          character. The{" "}
          <Link href="/docs/items" className="underline underline-offset-2">
            Items
          </Link>{" "}
          page lists the bows and the arrows the archery tree is trained with.
        </p>
      </DocsArticleHeader>
      {listSkillTreeDefinitions().map((tree) => (
        <SkillTreeWikiSection key={tree.tree_id} tree={tree} />
      ))}
    </article>
  );
}

export const metadata: Metadata = {
  title: "Skills",
  description: SKILLS_DESCRIPTION,
};
