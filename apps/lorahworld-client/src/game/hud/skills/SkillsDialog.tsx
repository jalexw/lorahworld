"use client";

import { useCallback, useEffect, useMemo, useState, type ReactElement } from "react";
import {
  Button,
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@schemavaults/ui";
import GameDialogContent from "@/game/hud/dialog/GameDialogContent";
import GameDialogClose from "@/game/hud/dialog/GameDialogClose";
import {
  SKILL_TREE_CATEGORY_NAMES,
  getSkillPointsAvailable,
  getSkillTreeProgress,
  listSkillTreesInCategory,
  skillTreeCategoryIds,
  skillTreeIds,
  type SkillTreeId,
} from "@lorahworld/common/SkillTrees";
import useSkillsOpenStore from "@/stores/useSkillsOpenStore";
import useInventoryStore from "@/stores/useInventoryStore";
import useSkillsStore from "@/stores/useSkillsStore";
import useSkillsWhileOpen from "./useSkillsWhileOpen";
import useGameServerConnectionRef from "@/game/hooks/useGameServerConnectionRef";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import { playSoundEffect } from "@/game/audio/GameAudioPlayer";
import {
  buildSkillTreeView,
  type ISkillNodeView,
  type ISkillTreeView,
} from "@/game/skills/skill-tree-view";
import { pickSkillTreeToOpen } from "@/game/skills/skill-level-ups";
import SkillTreePanel from "./SkillTreePanel";

/**
 * The skills dialog (K key): one skill tree at a time — picked from a row
 * of buttons per category (weapons, magic, body), each showing the points
 * waiting in it, and opening on a tree with points to spend — its level and
 * points, and its skills to learn. Server-authoritative like the inventory
 * menu: a click asks the server to spend the point, and the dialog
 * re-renders from the `skillsUpdated` snapshot that answers it. Reset takes
 * back every point in the tree (the experience stays). Learned abilities
 * are bound to weapons from the inventory menu (I).
 */
export default function SkillsDialog(): ReactElement {
  const open = useSkillsOpenStore((state) => state.open);
  const setOpen = useSkillsOpenStore((state) => state.setOpen);
  const skills = useSkillsWhileOpen(open);
  const synced = useSkillsStore((state) => state.synced);
  const connectionRef = useGameServerConnectionRef();
  const uid: string = useActiveUserUid();
  const [treeId, setTreeId] = useState<SkillTreeId>(skillTreeIds[0]);

  const requestedTreeId = useSkillsOpenStore((state) => state.requested_tree_id);
  // What the player carries: a grimoire's skill is learnable only in hand
  const inventorySlots = useInventoryStore((state) => state.slots);

  // Opening the dialog lands on the tree it was asked to (a grimoire's), or
  // on a tree with points to spend
  useEffect(() => {
    if (open) {
      setTreeId((current) =>
        requestedTreeId ?? pickSkillTreeToOpen(useSkillsStore.getState().skills, current),
      );
    }
  }, [open, requestedTreeId]);

  const view: ISkillTreeView = useMemo(
    () =>
      buildSkillTreeView(treeId, getSkillTreeProgress(skills, treeId), {
        hasItem: (item_type_id) =>
          inventorySlots.some((item) => item?.item_type_id === item_type_id),
      }),
    [skills, treeId, inventorySlots],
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
      <GameDialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="font-display tracking-wide">Skills</DialogTitle>
          <DialogDescription>
            {synced
              ? "Every level a tree earns is a point to spend on its skills. Click a glowing skill to learn a rank; bind learned abilities to a weapon in your inventory (I). Press K or Esc to close."
              : "Waiting for the server's skill progress…"}
          </DialogDescription>
        </DialogHeader>
        {skillTreeIds.length > 1 && (
          <div className="flex flex-col gap-1.5">
            {skillTreeCategoryIds.map((category) => (
              <div
                key={category}
                role="tablist"
                aria-label={`${SKILL_TREE_CATEGORY_NAMES[category]} skill trees`}
                className="flex flex-row flex-wrap items-center gap-2"
              >
                <span className="w-16 shrink-0 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  {SKILL_TREE_CATEGORY_NAMES[category]}
                </span>
                {listSkillTreesInCategory(category).map((tree) => {
                  const points: number = getSkillPointsAvailable(
                    tree.tree_id,
                    getSkillTreeProgress(skills, tree.tree_id),
                  );
                  return (
                    <Button
                      key={tree.tree_id}
                      role="tab"
                      aria-selected={tree.tree_id === treeId}
                      variant={tree.tree_id === treeId ? "default" : "outline"}
                      size="sm"
                      onClick={(): void => setTreeId(tree.tree_id)}
                      className="hover:cursor-pointer pointer-events-auto"
                    >
                      {tree.display_name}
                      {points > 0 && (
                        <span
                          aria-label={`${points} point${points === 1 ? "" : "s"} to spend`}
                          className="ml-1 rounded-full bg-emerald-500 px-1.5 text-[10px] font-bold leading-4 text-white"
                        >
                          {points}
                        </span>
                      )}
                    </Button>
                  );
                })}
              </div>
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
          <GameDialogClose asChild>
            <Button className="hover:cursor-pointer pointer-events-auto">Close</Button>
          </GameDialogClose>
        </DialogFooter>
      </GameDialogContent>
    </Dialog>
  );
}
