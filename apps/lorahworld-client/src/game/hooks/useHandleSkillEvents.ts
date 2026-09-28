"use client";

import { useEffect } from "react";
import { useToast } from "@schemavaults/ui";
import type { AnnounceSkillsUpdatedEvent } from "@lorahworld/common/SocketEvents";
import { getSkillTreeDefinition } from "@lorahworld/common/SkillTrees";
import useGameServerConnectionRef from "@/game/hooks/useGameServerConnectionRef";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import useSkillsStore from "@/stores/useSkillsStore";
import { playSoundEffect } from "@/game/audio/GameAudioPlayer";
import { findSkillTreeLevelUps } from "@/game/skills/skill-level-ups";

/**
 * Mirrors the local player's `skillsUpdated` snapshots into the skills
 * store (the skills dialog and the bow's draw time read it), and announces
 * a tree reaching a new level — a toast pointing at the skills dialog and a
 * chime — whenever experience earned in play crosses a level boundary. The
 * snapshot that arrives on joining is not a level up.
 */
export default function useHandleSkillEvents(): void {
  const connectionRef = useGameServerConnectionRef();
  const uid: string = useActiveUserUid();
  const { toast } = useToast();

  useEffect(() => {
    if (!connectionRef.current) {
      return;
    }
    const connection = connectionRef.current;
    let cancel: boolean = false;

    function onSkillsUpdated(event: AnnounceSkillsUpdatedEvent): void {
      if (cancel) return;
      // Only ever sent to its owner, but never trust the wire blindly
      if (event.uid !== uid) return;
      const store = useSkillsStore.getState();
      const level_ups = store.synced
        ? findSkillTreeLevelUps(store.skills, event.skills)
        : [];
      store.setSkills(event.skills);
      for (const level_up of level_ups) {
        playSoundEffect("level_up");
        toast({
          title: `${getSkillTreeDefinition(level_up.tree_id).display_name} level ${level_up.level}!`,
          description: `You have ${level_up.points_available} skill point${
            level_up.points_available === 1 ? "" : "s"
          } to spend — press K to open your skills.`,
        });
      }
    }

    connection.io.on("skillsUpdated", onSkillsUpdated);

    return function unsubscribe(): void {
      cancel = true;
      connection.io.off("skillsUpdated", onSkillsUpdated);
    };
  }, [connectionRef, uid, toast]);
}
