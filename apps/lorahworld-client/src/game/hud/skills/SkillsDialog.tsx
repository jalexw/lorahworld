"use client";

import { useCallback, useMemo, useState, type ReactElement } from "react";
import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@schemavaults/ui";
import {
  getSkillTreeDefinition,
  getSkillTreeProgress,
  skillTreeIds,
  type SkillTreeId,
} from "@lorahworld/common/SkillTrees";
import useSkillsOpenStore from "@/stores/useSkillsOpenStore";
import useSkillsStore from "@/stores/useSkillsStore";
import useGameServerConnectionRef from "@/game/hooks/useGameServerConnectionRef";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import { playSoundEffect } from "@/game/audio/GameAudioPlayer";
import {
  buildSkillTreeView,
  type ISkillNodeView,
  type ISkillTreeView,
} from "@/game/skills/skill-tree-view";
import SkillTreePanel from "./SkillTreePanel";

/**
 * The skills dialog (K key): one skill tree at a time (a row of buttons
 * picks the tree once there is more than one), its level and points, and
 * its skills to learn. Server-authoritative like the inventory menu: a
 * click asks the server to spend the point, and the dialog re-renders from
 * the `skillsUpdated` snapshot that answers it. Reset takes back every point
 * in the tree (the experience stays).
 */
export default function SkillsDialog(): ReactElement {
  const open = useSkillsOpenStore((state) => state.open);
  const setOpen = useSkillsOpenStore((state) => state.setOpen);
  const skills = useSkillsStore((state) => state.skills);
  const synced = useSkillsStore((state) => state.synced);
  const connectionRef = useGameServerConnectionRef();
  const uid: string = useActiveUserUid();
  const [treeId, setTreeId] = useState<SkillTreeId>(skillTreeIds[0]);

  const view: ISkillTreeView = useMemo(
    () => buildSkillTreeView(treeId, getSkillTreeProgress(skills, treeId)),
    [skills, treeId],
  );

  const onLearn = useCallback(
    (node: ISkillNodeView): void => {
      playSoundEffect("equip_swap");
      connectionRef.current?.spendSkillPoint({
        type: "spendSkillPoint",
        uid,
        tree_id: treeId,
        skill_id: node.skill.skill_id,
        timestamp: Date.now(),
      });
    },
    [connectionRef, uid, treeId],
  );

  const onReset = useCallback((): void => {
    connectionRef.current?.resetSkillTree({
      type: "resetSkillTree",
      uid,
      tree_id: treeId,
      timestamp: Date.now(),
    });
  }, [connectionRef, uid, treeId]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Skills</DialogTitle>
          <DialogDescription>
            {synced
              ? "Every level a tree earns is a point to spend on its skills. Click a glowing skill to learn a rank. Press K or Esc to close."
              : "Waiting for the server's skill progress…"}
          </DialogDescription>
        </DialogHeader>
        {skillTreeIds.length > 1 && (
          <div role="tablist" className="flex flex-row flex-wrap gap-2">
            {skillTreeIds.map((id) => (
              <Button
                key={id}
                role="tab"
                aria-selected={id === treeId}
                variant={id === treeId ? "default" : "outline"}
                size="sm"
                onClick={(): void => setTreeId(id)}
                className="hover:cursor-pointer pointer-events-auto"
              >
                {getSkillTreeDefinition(id).display_name}
              </Button>
            ))}
          </div>
        )}
        <SkillTreePanel view={view} onLearn={onLearn} />
        <DialogFooter className="gap-2 sm:justify-between">
          <Button
            variant="outline"
            disabled={view.points_spent === 0}
            onClick={onReset}
            className="hover:cursor-pointer pointer-events-auto"
          >
            Reset {view.tree.display_name} ({view.points_spent} spent)
          </Button>
          <DialogClose asChild>
            <Button className="hover:cursor-pointer pointer-events-auto">Close</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
