import "server-only";
import type { ReactElement } from "react";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@schemavaults/ui";
import type { IPrefabDefinition } from "@lorahworld/common/Prefabs";
import {
  buildPrefabWikiStats,
  countPrefabBlocks,
  prefabWikiAnchorId,
  WikiStatList,
} from "@/components/docs";
import BlockCountChips from "./block-count-chips";

/** One of the map editor's prefabs: what it is, its size, what it lays. */
export default function PrefabWikiEntry({ prefab }: { prefab: IPrefabDefinition }): ReactElement {
  return (
    <Card id={prefabWikiAnchorId(prefab.prefab_id)} className="scroll-mt-4">
      <CardHeader className="flex flex-col gap-1.5 space-y-0">
        <CardTitle className="text-xl">{prefab.display_name}</CardTitle>
        <CardDescription>{prefab.description}</CardDescription>
        <div className="flex flex-row flex-wrap items-center gap-2">
          <Badge variant="secondary">Map editor</Badge>
          {prefab.seeded && <Badge variant="outline">Rolled from a seed</Badge>}
          <code className="rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">{prefab.prefab_id}</code>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <WikiStatList stats={buildPrefabWikiStats(prefab)} />
        <BlockCountChips counts={countPrefabBlocks(prefab)} />
      </CardContent>
    </Card>
  );
}
