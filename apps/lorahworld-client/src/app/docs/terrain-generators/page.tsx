import "server-only";
import type { ReactElement } from "react";
import type { Metadata } from "next";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@schemavaults/ui";
import {
  listTerrainGenerators,
  resolveTerrainGenerator,
  type IChunkTerrainGenerator,
} from "@lorahworld/common/ChunkTerrainGenerator";
import {
  buildTerrainGeneratorWikiStats,
  DocsArticleHeader,
  isDefaultTerrainGenerator,
  terrainGeneratorWikiAnchorId,
  WikiStatList,
  type WikiStat,
} from "@/components/docs";

const TERRAIN_GENERATORS_DESCRIPTION =
  "Every terrain generator a world can be created with, and the kind of landscape each one rolls.";

function TerrainGeneratorWikiEntry({
  generator,
}: {
  generator: IChunkTerrainGenerator;
}): ReactElement {
  const stats: WikiStat[] = buildTerrainGeneratorWikiStats(generator);

  return (
    <Card
      id={terrainGeneratorWikiAnchorId(generator.id)}
      className="scroll-mt-4"
    >
      <CardHeader className="flex flex-col gap-1.5 space-y-0">
        <CardTitle className="text-xl">{generator.display_name}</CardTitle>
        <CardDescription>{generator.description}</CardDescription>
        <div className="flex flex-row flex-wrap items-center gap-2">
          {isDefaultTerrainGenerator(generator) && (
            <Badge variant="default">Default for new worlds</Badge>
          )}
          <code className="rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">
            {generator.id}
          </code>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <WikiStatList stats={stats} />
      </CardContent>
    </Card>
  );
}

export default function DocsTerrainGeneratorsPage(): ReactElement {
  const generators: readonly IChunkTerrainGenerator[] = listTerrainGenerators();
  const defaultGenerator: IChunkTerrainGenerator = resolveTerrainGenerator();

  return (
    <article className="flex flex-col gap-6">
      <DocsArticleHeader
        title="Terrain Generators"
        description={TERRAIN_GENERATORS_DESCRIPTION}
      >
        <p className="text-sm text-muted-foreground">
          A world picks one generator when it is created and keeps it for life
          — new worlds start with {defaultGenerator.display_name}, and a world
          made under an older default keeps rolling the terrain it was born
          with. Generation is deterministic: the world&rsquo;s id seeds the
          noise, and each chunk is generated once — the first time a player
          roams near it — then persisted, so every visit to the same place
          finds the same landscape.
        </p>
        <p className="text-sm text-muted-foreground">
          Height levels below are the quantized plateaus a chunk&rsquo;s
          surface can sit at. Neighbouring chunks a level or two apart are
          joined by walkable ramps; anything steeper becomes a cliff face that
          acts as a wall.
        </p>
      </DocsArticleHeader>

      <section className="flex flex-col gap-4">
        {generators.map((generator: IChunkTerrainGenerator) => (
          <TerrainGeneratorWikiEntry key={generator.id} generator={generator} />
        ))}
      </section>
    </article>
  );
}

export const metadata: Metadata = {
  title: "Terrain Generators",
  description: TERRAIN_GENERATORS_DESCRIPTION,
};
