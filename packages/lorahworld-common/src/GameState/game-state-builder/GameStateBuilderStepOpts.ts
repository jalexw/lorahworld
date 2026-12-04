// GameStateBuilderStepOpts.ts
//
// What each simulation step is handed (see ../simulation): the state, config
// and logger, a snapshot of the players it reckons with, and callbacks into
// the builder's logs — plus what the builder does when the steps report a
// death. Protected and overridable, so a test can reach a step's context.

import type { ServerMobState } from "@/Combat/ServerMobState";
import type { TCombatEntityRef } from "@/Combat/CombatEntityRef";
import {
  creditPartyQuestKill,
  creditPlayersQuestDungeonClear,
  creditTutorialDefeat,
  dropInventoryOnDeath,
  dropMobLoot,
  type IArcherySimulationOpts,
  type IBlockEditSimulationOpts,
  type ICraftingSimulationOpts,
  type IDroppedItemSimulationOpts,
  type IDungeonPortalSiteOpts,
  type IFishingSimulationOpts,
  type IHeldItemsOpts,
  type IMapEditorSimulationOpts,
  type INpcDialogOpts,
  type IQuestSimulationOpts,
} from "../simulation";
import GameStateBuilderCore from "./GameStateBuilderCore";

export abstract class GameStateBuilderStepOpts extends GameStateBuilderCore {
  /**
   * The state, config, and combat log handed to each combat action and
   * simulation step. The living-player list is snapshotted here, so a player
   * killed part-way through a step still counts as a target for the rest of
   * it — and holds only the tangible players, so spectators are never a
   * target (see `tangiblePlayers`).
   */
  protected combatSimulationOpts(): IArcherySimulationOpts {
    return {
      state: this.state,
      config: this.config,
      logger: this.logger,
      livingPlayers: [...this.tangiblePlayers],
      log: this.logs.to("combat"),
      // A killing blow spills the victim's pockets per the world's
      // inventory-on-death rule, right where the body fell
      onPlayerKilled: (uid: string): void => {
        this.spillInventoryOnDeath(uid);
      },
      // ...and a slain mob drops its loot where it fell
      onMobKilled: (mob: ServerMobState, source: TCombatEntityRef): void => {
        dropMobLoot(this.droppedItemSimulationOpts(), mob);
        // ...and a training dummy knocked down counts towards its killer's
        // tutorial
        if (source.kind === "player" && creditTutorialDefeat(this.state, mob, source)) {
          this.logs.push("tutorial", { kind: "tutorialProgress", uid: source.uid });
        }
        // ...and towards the quests that ask for it of its killer and of
        // their party members near them
        if (source.kind === "player") {
          creditPartyQuestKill(this.questSimulationOpts(), source.uid, mob.mob_type_id);
        }
      },
      // A shot spends an arrow; a missed arrow is left lying on the ground
      logInventory: this.logs.to("inventory"),
      // A flower field plants its flowers on the block grid
      logBlockEdit: this.logs.to("blockEdit"),
    };
  }

  /** See simulation/apply-death-drops.ts; fired by the damage helpers. */
  protected spillInventoryOnDeath(uid: string): void {
    const drops = dropInventoryOnDeath(this.droppedItemSimulationOpts(), uid);
    if (drops) {
      this.logger.verbose(
        `Player '${uid}' died and dropped ${drops.dropped_item_ids.length} stack(s) (${this.state.inventory_on_death}).`,
      );
    }
  }

  /** Like combatSimulationOpts, but logging into the block edit log. */
  protected blockEditSimulationOpts(): IBlockEditSimulationOpts {
    return {
      state: this.state,
      config: this.config,
      logger: this.logger,
      livingPlayers: [...this.tangiblePlayers],
      log: this.logs.to("blockEdit"),
      logInventory: this.logs.to("inventory"),
      // A harvest earns botany experience (skillsUpdated)
      logCombat: this.logs.to("combat"),
    };
  }

  /** Like combatSimulationOpts, but logging into the inventory log. */
  protected droppedItemSimulationOpts(): IDroppedItemSimulationOpts {
    return {
      state: this.state,
      config: this.config,
      logger: this.logger,
      livingPlayers: [...this.tangiblePlayers],
      log: this.logs.to("inventory"),
    };
  }

  /** See simulation/apply-held-items.ts. */
  protected heldItemsOpts(): IHeldItemsOpts {
    return { state: this.state, log: this.logs.to("inventory") };
  }

  /** Like droppedItemSimulationOpts, plus the combat log a brew's experience goes to. */
  protected craftingSimulationOpts(): ICraftingSimulationOpts {
    return { ...this.droppedItemSimulationOpts(), logCombat: this.logs.to("combat") };
  }

  /** Like droppedItemSimulationOpts, plus the combat log (fishing experience) and the fishing log. */
  protected fishingSimulationOpts(): IFishingSimulationOpts {
    return {
      ...this.droppedItemSimulationOpts(),
      logCombat: this.logs.to("combat"),
      logFishing: this.logs.to("fishing"),
    };
  }

  /** See simulation/quests/: the quests' own log, and the inventory's and combat log's for rewards. */
  protected questSimulationOpts(): IQuestSimulationOpts {
    return {
      state: this.state,
      config: this.config,
      logger: this.logger,
      logQuest: this.logs.to("quest"),
      logInventory: this.logs.to("inventory"),
      logCombat: this.logs.to("combat"),
    };
  }

  /** See simulation/npcs/: the talk's own log, and the tutorial's, inventory's and quests' for what replies do. */
  protected npcDialogOpts(): INpcDialogOpts {
    return {
      ...this.questSimulationOpts(),
      state: this.state,
      log: this.logs.to("npc"),
      logTutorial: this.logs.to("tutorial"),
      logInventory: this.logs.to("inventory"),
    };
  }

  protected mapEditorSimulationOpts(): IMapEditorSimulationOpts {
    return { state: this.state, config: this.config, logBlockEdit: this.logs.to("blockEdit") };
  }

  /** What the dungeon steps operate on (see simulation/dungeon/). */
  protected dungeonSimulationOpts(): IDungeonPortalSiteOpts {
    return {
      state: this.state,
      config: this.config,
      logger: this.logger,
      livingPlayers: [...this.tangiblePlayers],
      log: this.logs.to("dungeon"),
      logBlockEdit: this.logs.to("blockEdit"),
      // Everyone taking part in a dungeon as it falls counts it for their quests
      onDungeonCleared: (uids: readonly string[]): void => {
        creditPlayersQuestDungeonClear(this.questSimulationOpts(), uids);
      },
    };
  }
}

export default GameStateBuilderStepOpts;
