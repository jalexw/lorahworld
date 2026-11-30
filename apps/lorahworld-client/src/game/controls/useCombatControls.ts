"use client";

import { useEffect, useMemo, useRef } from "react";
import { useToast } from "@schemavaults/ui";
import {
  getItemTypeDefinition,
  type IInventoryItem,
  type ItemTypeDefinition,
  type ItemUseAction,
} from "@lorahworld/common/Inventory";
import {
  DEFAULT_MELEE_STRIKE_ID,
  getSpellCooldownSeconds,
  getSpellDefinition,
  getSpellManaCost,
  getSpellRecastSeconds,
  resolveMeleeStrike,
  type MeleeStrikeId,
  type SpellDefinition,
  type SpellId,
} from "@lorahworld/common/Combat";
import { findSkillTaughtByGrimoire } from "@lorahworld/common/SkillTrees";
import { getPotionDefinition, isPotionDrinkPointless } from "@lorahworld/common/Potions";
import useSkillsOpenStore from "@/stores/useSkillsOpenStore";
import useSkillsStore from "@/stores/useSkillsStore";
import useItemAbilitySelectionStore from "@/stores/useItemAbilitySelectionStore";
import { resolveHeldAbilities } from "@/game/abilities/held-ability";
import useGameServerConnectionRef from "@/game/hooks/useGameServerConnectionRef";
import type GameServerConnection from "@/lib/GameServerConnection";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import useInventoryStore from "@/stores/useInventoryStore";
import useCameraOrientationStore from "@/stores/useCameraOrientationStore";
import useCameraViewModeStore from "@/stores/useCameraViewModeStore";
import useGameMenuOpenStore from "@/stores/useGameMenuOpenStore";
import { isMenuDialogOpen } from "@/stores/menu-dialogs";
import usePointerLockStore from "@/stores/usePointerLockStore";
import { isAimEngaged } from "@/game/controls/aim-engaged";
import type { IGameActions } from "@/game/controls/game-actions";
import usePlayerStatesStore from "@/stores/usePlayerStatesStore";
import useLocalPlayerCombatStore from "@/stores/useLocalPlayerCombatStore";
import { playSoundEffect } from "@/game/audio/GameAudioPlayer";
import { STRIKE_ANIMATIONS, getStrikeAnimation } from "@/game/combat/strike-animations";
import computeAimedWorldTarget from "@/game/world/blocks/aimed-block-target";
import placementFacingForCameraYaw from "@/game/world/blocks/placement-facing";
import wouldSolidBlockOverlapLocalPlayer from "@/game/world/blocks/local-block-edit-checks";
import useBlocksStore from "@/stores/useBlocksStore";
import createBlockMiningController, {
  type IBlockMiningController,
} from "./block-mining-controller";
import createBowDrawController, {
  type IBowDrawController,
} from "@/game/archery/bow-draw-controller";
import usePlayerMovementsStore from "@/stores/usePlayerMovementsStore";
import useSelectedCharacterStore from "@/hooks/useSelectedCharacterStore";
import { resolvePortalPlacementDestination } from "@/game/world/blocks/portal-placement";
import { createWorldBlock } from "@lorahworld/common/Blocks";
import {
  performFarmingAction,
  resolveAimedFarmingAction,
} from "./farming-controls";
import { openAimedChest } from "@/game/chests/chest-controls";
import { openAimedCraftingStation } from "@/game/crafting/station-controls";
import { talkToAimedNpc } from "@/game/npcs/npc-controls";
import { sleepInAimedBed } from "@/game/beds/bed-controls";
import { shearAimedMob } from "@/game/shearing/shear-controls";
import { createFishingControls, type IFishingControls } from "@/game/fishing/fishing-controls";
import { isWorldBuildingEnabled } from "@/stores/useWorldBuildingStore";
import { readPlayerGameMode } from "@/game/hooks/usePlayerGameMode";
import createMapEditorControls, {
  type IMapEditorControls,
} from "@/game/map-editor/map-editor-controls";

/**
 * How long each combat action clip overrides the movement animation for.
 * The plain swing — which mining, placing and farming play too — is the
 * `swing` strike's (clips/attacking.ts); each strike's own is in
 * `game/combat/strike-animations.ts`. The cast must stay in sync with
 * clips/casting.ts.
 */
const MELEE_ACTION_ANIMATION_SECONDS = STRIKE_ANIMATIONS.swing.duration_seconds;
const CAST_ACTION_ANIMATION_SECONDS = 0.45;
/**
 * Eating (or drinking a potion) raises the hand like a cast; also the local
 * pacing between bites and sips.
 */
const EAT_ACTION_ANIMATION_SECONDS = 0.45;

/**
 * Local pacing for block placement: the server enforces reach and cell
 * rules, this just avoids hammering it with a request per rendered frame
 * while the button autorepeats through a click storm. (Breaking is paced by
 * the block's hardness instead — see block-mining-controller.ts.)
 */
const BLOCK_EDIT_LOCAL_COOLDOWN_SECONDS = 0.15;
/** How often, at most, the "building is disabled" toast shows. */
const BUILDING_DISABLED_TOAST_INTERVAL_MS = 4000;

/**
 * Whether left click with this item (null = empty hand) mines blocks: an
 * empty hand and anything that is not a weapon or spell focus always does,
 * and a melee weapon does too when it doubles as a tool (it lists mining
 * speeds). Spell foci and bows never mine — their left click is the cast
 * or the draw.
 */
export function canItemMine(
  definition: Pick<ItemTypeDefinition, "use_action" | "mining_speed"> | null,
): boolean {
  const useAction = definition?.use_action;
  if (
    !useAction ||
    useAction.kind === "place_block" ||
    useAction.kind === "consume" ||
    useAction.kind === "drink" ||
    useAction.kind === "equip" ||
    useAction.kind === "till" ||
    useAction.kind === "plant" ||
    useAction.kind === "study" ||
    useAction.kind === "shear" ||
    useAction.kind === "fish"
  ) {
    return true;
  }
  if (useAction.kind === "melee") {
    return definition?.mining_speed !== undefined;
  }
  return false;
}

/**
 * Click handling follows the Minecraft convention: left click is the
 * "attack" hand, right click is the "use" hand.
 *
 * Left click acts through the equipped hotbar item's {@link ItemUseAction}:
 * a melee weapon strikes (each strike playing its own animation and sound,
 * see strike-animations.ts), a spell focus casts along the camera's aim — each
 * with the ability selected for it on the ability bar (R switches: a
 * staff's bound spells, a sword's techniques; see held-ability.ts) — a bow
 * is drawn for as long as the button is held and loosed along the aim when
 * it is let go (see bow-draw-controller.ts), and
 * anything else — a block item, an item with no use action, or an empty
 * hand (players spawn with empty pockets, so bare-handed mining is how the
 * first block is ever gathered) — mines: *holding* the button breaks the
 * block the crosshair points at once its hardness has been worked through
 * (see block-mining-controller.ts). A tool that is also a weapon (the axe)
 * mines when the crosshair is on a block and swings otherwise.
 *
 * Right click "uses" the equipped item: it places a block item's block into
 * the aimed-at grid cell, eats one of a food item, drinks one of a potion,
 * casts a spell focus's secondary spell (the healing staff's self-mend) if
 * it has one, opens a grimoire (the skills dialog, on the spell it
 * teaches), tills the ground with a hoe, sows seeds on tilled soil, shears
 * the aimed sheep with shears (see shearing/shear-controls.ts), or
 * lowers a drawn bow without loosing it — it does nothing for anything
 * else. Before any of that, an NPC under the crosshair is talked to (see
 * npcs/npc-controls.ts), a chest is opened (see
 * chests/chest-controls.ts), a crafting station opens the crafting dialog
 * at it (see crafting/station-controls.ts), a bed becomes the player's
 * spawn point (see beds/bed-controls.ts), and a ripe crop or a full bee
 * hive is harvested, whatever is held (see farming-controls.ts). Block,
 * food and potion requests name the equipped slot, since the server takes
 * the block, the food or the potion out of the inventory.
 * Clicks only count while the pointer is locked (the first click on the
 * canvas acquires the lock instead) and no menu is open. Cooldowns, mana,
 * reach, and cell rules are enforced server-side; the local gates here just
 * avoid spamming doomed requests and keep the action animations honest.
 *
 * A player whose game mode edits the map has the map editor's tools in
 * both hands instead — the palette's blocks, the prefabs, the terrain brush
 * (see game/map-editor/map-editor-controls.ts) — whatever the hotbar holds.
 *
 * The same two hands are returned as {@link IGameActions} for the touch
 * controls' Attack and Use buttons (hud/touch/), which have no mouse and
 * no pointer lock: a press there runs exactly the code a click does.
 */
export default function useCombatControls(): IGameActions {
  const connectionRef = useGameServerConnectionRef();
  const uid: string = useActiveUserUid();
  const { toast } = useToast();
  // The actions live in the effect below (they close over its controllers);
  // the stable object returned calls through to whichever are mounted.
  const actionsRef = useRef<IGameActions | null>(null);

  useEffect(() => {
    // performance.now() timestamps before which each action is unavailable
    let meleeReadyAtMs: number = 0;
    let castReadyAtMs: number = 0;
    // Per spell with a recast of its own (a buff, a great strike): when it
    // may be cast again, mirroring the server's `spell_recast_ticks`
    const spellRecastReadyAtMs: Map<SpellId, number> = new Map();
    let blockEditReadyAtMs: number = 0;
    let eatReadyAtMs: number = 0;
    let buildingDisabledToastReadyAtMs: number = 0;

    /** Say (now and then, not every click) why nothing happens to the blocks. */
    function notifyBuildingDisabled(now: number): void {
      if (now < buildingDisabledToastReadyAtMs) {
        return;
      }
      buildingDisabledToastReadyAtMs = now + BUILDING_DISABLED_TOAST_INTERVAL_MS;
      toast({
        title: "Building is disabled here",
        description: "Nobody can place or break blocks in this world.",
      });
    }

    // Hold-to-mine: begun on left mousedown, ended on mouseup. Each swing
    // while mining plays the same arm clip as a melee attack plus a knock.
    const mining: IBlockMiningController = createBlockMiningController({
      uid,
      getConnection: (): GameServerConnection | null => connectionRef.current,
      onSwing: (): void => {
        useLocalPlayerCombatStore
          .getState()
          .triggerAction("attacking", MELEE_ACTION_ANIMATION_SECONDS * 1000);
        playSoundEffect("mine_block");
      },
      canMineWith: (item_type_id): boolean =>
        canItemMine(item_type_id ? getItemTypeDefinition(item_type_id) : null),
    });

    // A map editor's hands: the palette, prefabs and the terrain brush
    const mapEditor: IMapEditorControls = createMapEditorControls({
      uid,
      getConnection: (): GameServerConnection | null => connectionRef.current,
      notify: toast,
      onEdit: (): void => {
        useLocalPlayerCombatStore
          .getState()
          .triggerAction("attacking", MELEE_ACTION_ANIMATION_SECONDS * 1000);
      },
    });

    // A fishing rod's right click: cast at the water, or reel in
    const fishing: IFishingControls = createFishingControls({
      uid,
      getConnection: (): GameServerConnection | null => connectionRef.current,
      notify: toast,
    });

    // Hold-to-draw: begun on left mousedown, loosed on mouseup
    const bow: IBowDrawController = createBowDrawController({
      uid,
      getConnection: (): GameServerConnection | null => connectionRef.current,
      onNoAmmo: (): void => {
        toast({
          title: "Out of arrows",
          description:
            "A bow needs arrows. Goblins carry them, and a missed shot can be picked back up where it landed.",
        });
      },
    });

    /**
     * The "attack" hand (button 0) or the "use" hand (button 2) went down —
     * a mouse button while pointer-locked, or a touch action button.
     */
    function press(button: 0 | 2): void {
      if (useGameMenuOpenStore.getState().open) {
        return;
      }
      // The inventory, the skills, the map or an open chest (menu-dialogs.ts)
      if (isMenuDialogOpen()) {
        return;
      }
      const connection = connectionRef.current;
      if (!connection) {
        return;
      }
      // Dead players swing at nothing (undefined = no state broadcast yet)
      const playerState = usePlayerStatesStore.getState().player_states[uid];
      if (playerState && playerState.health <= 0) {
        return;
      }
      // A map editor's hands are the map editor's tools...
      const gameMode = readPlayerGameMode(uid);
      if (gameMode.edits_map) {
        mapEditor.press(button);
        return;
      }
      // ...and spectators act on nothing (the server would drop it all
      // anyway)
      if (!gameMode.interacts) {
        return;
      }

      const inventory = useInventoryStore.getState();
      const equippedSlot: number = inventory.selectedSlotIndex;
      const equipped: IInventoryItem | null =
        inventory.slots[equippedSlot] ?? null;
      const useAction: ItemUseAction | undefined = equipped
        ? getItemTypeDefinition(equipped.item_type_id).use_action
        : undefined;

      const now: number = performance.now();
      const { yaw, pitchByMode } = useCameraOrientationStore.getState();
      const skills = useSkillsStore.getState().skills;
      // What left click does with this weapon: its own ability, or the
      // bound one selected on the ability bar
      const heldAbility = resolveHeldAbilities(
        equipped,
        skills,
        useItemAbilitySelectionStore.getState().selected,
      )?.option?.ability;

      /**
       * Cast one of the equipped focus's spells along the camera's aim. The
       * server enforces mana, the shared cast cooldown and full health for a
       * self-heal; the gates here just skip casts it would refuse anyway.
       */
      // A wand casts quicker (and softer) than a staff
      const spellFocus = equipped
        ? (getItemTypeDefinition(equipped.item_type_id).spell_focus ?? null)
        : null;
      const castSpell = (spell: SpellDefinition): void => {
        if (now < castReadyAtMs) {
          return;
        }
        // A buff or a great strike waits on its own recast too
        if (now < (spellRecastReadyAtMs.get(spell.spell_id) ?? 0)) {
          return;
        }
        // The caster's school skills tune the cost and the cooldown
        if (playerState && playerState.mana < getSpellManaCost(spell, skills, spellFocus)) {
          return;
        }
        // Nothing to mend: the server keeps the mana, so skip the cast
        if (
          (spell.effect.kind === "self_heal" || spell.effect.kind === "self_regen") &&
          playerState &&
          playerState.health >= playerState.max_health
        ) {
          return;
        }
        castReadyAtMs = now + getSpellCooldownSeconds(spell, skills, spellFocus) * 1000;
        const recast: number = getSpellRecastSeconds(spell, skills, spellFocus);
        if (recast > 0) {
          spellRecastReadyAtMs.set(spell.spell_id, now + recast * 1000);
        }
        const mode = useCameraViewModeStore.getState().mode;
        useLocalPlayerCombatStore
          .getState()
          .triggerAction("casting", CAST_ACTION_ANIMATION_SECONDS * 1000);
        playSoundEffect("cast_spell");
        connection.castSpell({
          type: "castSpell",
          uid,
          spell_id: spell.spell_id,
          inventory_slot: equippedSlot,
          yaw,
          pitch: pitchByMode[mode],
          timestamp: Date.now(),
        });
      };

      // Right click: "use" the equipped item, Minecraft-style — for a block
      // item that means placing its block into the aimed-at cell, for food
      // it means eating one, for a potion drinking one, for a focus with a
      // second spell it means casting that one (a self-mend).
      if (button === 2) {
        // A drawn bow is lowered without a shot
        if (bow.drawing) {
          bow.cancel();
          return;
        }
        // An NPC under the crosshair is talked to, whatever is held; a
        // chest opens, and so does a crafting station, at its own recipes;
        // a bed becomes our spawn point here
        if (
          talkToAimedNpc(uid, connection) ||
          openAimedChest(uid) ||
          openAimedCraftingStation(uid) ||
          sleepInAimedBed(uid, connection)
        ) {
          return;
        }
        // A fishing rod casts at the aimed water, or reels its line in
        if (useAction?.kind === "fish") {
          fishing.use(equippedSlot);
          return;
        }
        // Shears clip the aimed sheep's fleece (and do nothing else)
        if (useAction?.kind === "shear") {
          if (now >= blockEditReadyAtMs && shearAimedMob(uid, connection, equippedSlot)) {
            blockEditReadyAtMs = now + BLOCK_EDIT_LOCAL_COOLDOWN_SECONDS * 1000;
            useLocalPlayerCombatStore
              .getState()
              .triggerAction("attacking", MELEE_ACTION_ANIMATION_SECONDS * 1000);
          }
          return;
        }
        // Farming: a ripe crop or full hive under the crosshair is
        // harvested whatever is held; a hoe tills, seeds are sown
        const farming = resolveAimedFarmingAction(uid, useAction);
        if (farming) {
          if (now < blockEditReadyAtMs) {
            return;
          }
          blockEditReadyAtMs = now + BLOCK_EDIT_LOCAL_COOLDOWN_SECONDS * 1000;
          useLocalPlayerCombatStore
            .getState()
            .triggerAction("attacking", MELEE_ACTION_ANIMATION_SECONDS * 1000);
          performFarmingAction(farming, { uid, connection, inventory_slot: equippedSlot });
          return;
        }
        if (useAction?.kind === "till" || useAction?.kind === "plant") {
          return; // nothing here to till or sow
        }
        if (useAction?.kind === "spell") {
          if (useAction.secondary_spell_id !== undefined) {
            castSpell(getSpellDefinition(useAction.secondary_spell_id));
          }
          return;
        }
        if (useAction?.kind === "consume" || useAction?.kind === "drink") {
          if (now < eatReadyAtMs) {
            return;
          }
          // Skip bites and sips the server would refuse anyway: food with
          // nothing to mend, a potion with nothing to restore
          const pointless: boolean =
            playerState !== undefined &&
            (useAction.kind === "drink"
              ? isPotionDrinkPointless(getPotionDefinition(useAction.potion_id), playerState)
              : playerState.health >= playerState.max_health);
          if (pointless) {
            return;
          }
          eatReadyAtMs = now + EAT_ACTION_ANIMATION_SECONDS * 1000;
          useLocalPlayerCombatStore
            .getState()
            .triggerAction("casting", EAT_ACTION_ANIMATION_SECONDS * 1000);
          playSoundEffect(useAction.kind === "drink" ? "drink_potion" : "eat_food");
          connection.consumeInventoryItem({
            type: "consumeInventoryItem",
            uid,
            slot: equippedSlot,
            timestamp: Date.now(),
          });
          return;
        }
        if (useAction?.kind === "study") {
          // Open the grimoire: the skills dialog, on the spell it teaches
          const taught = equipped ? findSkillTaughtByGrimoire(equipped.item_type_id) : null;
          if (taught) {
            playSoundEffect("equip_swap");
            useSkillsOpenStore.getState().openOnTree(taught.tree_id);
          }
          return;
        }
        if (useAction?.kind === "equip") {
          // Put the clothing on; the server swaps out whatever was worn
          // there and everyone hears about it
          playSoundEffect("equip_swap");
          connection.equipItem({
            type: "equipItem",
            uid,
            inventory_slot: equippedSlot,
            timestamp: Date.now(),
          });
          return;
        }
        if (!useAction || useAction.kind !== "place_block") {
          return;
        }
        if (!isWorldBuildingEnabled()) {
          notifyBuildingDisabled(now);
          return;
        }
        if (now < blockEditReadyAtMs) {
          return;
        }
        const target = computeAimedWorldTarget(uid);
        const place_cell = target?.place_cell ?? null;
        if (!place_cell) {
          return;
        }
        // Mirror the server's crush rule for the local player so a doomed
        // placement is skipped instead of flashing inside our own body
        const movement = usePlayerMovementsStore.getState().player_positions[uid];
        if (
          movement &&
          wouldSolidBlockOverlapLocalPlayer(
            {
              position: movement.position,
              appearance:
                useSelectedCharacterStore.getState().character?.appearance,
            },
            place_cell,
            useAction.block_type,
          )
        ) {
          return;
        }
        // A portal block needs to know where it leads: the destination set
        // by the chat's /portal command rides on the placement request (the
        // server verifies that world exists before resolving the placement).
        let portal_destination: string | undefined;
        if (useAction.block_type === "PORTAL") {
          const destination = resolvePortalPlacementDestination(uid, toast);
          if (!destination) {
            return;
          }
          portal_destination = destination;
        }
        blockEditReadyAtMs = now + BLOCK_EDIT_LOCAL_COOLDOWN_SECONDS * 1000;
        // Placing swings the arm like Minecraft's place gesture — the same
        // one-shot the melee attack plays, in third person and in the
        // first-person view model alike
        useLocalPlayerCombatStore
          .getState()
          .triggerAction("attacking", MELEE_ACTION_ANIMATION_SECONDS * 1000);
        // An orientable block (a stair, a chest) turns its front towards
        // us; every other block has no facing
        const facing = placementFacingForCameraYaw(useAction.block_type, yaw);
        // Show the block immediately; the server's blockPlaced confirms it
        // (or the pending edit rolls back if the server refused)
        useBlocksStore
          .getState()
          .optimisticPlaceBlock(
            createWorldBlock(useAction.block_type, place_cell, {
              ...(portal_destination !== undefined ? { portal_destination } : {}),
              ...(facing !== undefined ? { facing } : {}),
            }),
          );
        connection.placeBlock({
          type: "placeBlock",
          uid,
          position: place_cell,
          block_type: useAction.block_type,
          inventory_slot: equippedSlot,
          ...(portal_destination !== undefined ? { portal_destination } : {}),
          ...(facing !== undefined ? { facing } : {}),
          timestamp: Date.now(),
        });
        return;
      }

      // Left click with anything but a weapon or spell focus (a block item,
      // food, an inert item, or an empty hand) is the "attack" on blocks:
      // mining, for as long as the button is held. A melee tool (the axe)
      // mines too when the crosshair is on a block, and swings otherwise.
      const definition = equipped
        ? getItemTypeDefinition(equipped.item_type_id)
        : null;
      if (canItemMine(definition)) {
        const aimedAtBlock: boolean =
          computeAimedWorldTarget(uid)?.kind === "block";
        // Where nobody may break blocks a melee tool swings at the air
        // instead (no nagging mid-fight); anything else says why nothing
        // happens
        if (aimedAtBlock && !isWorldBuildingEnabled()) {
          if (useAction?.kind !== "melee") {
            notifyBuildingDisabled(now);
            return;
          }
        } else if (useAction?.kind !== "melee" || aimedAtBlock) {
          mining.begin();
          return;
        }
      }
      // A bow is drawn while the button is held (and needs arrows to draw)
      if (useAction?.kind === "bow") {
        bow.begin();
        return;
      }

      // Only weapons and spell foci reach this point (everything else mines)
      if (
        !useAction ||
        useAction.kind === "place_block" ||
        useAction.kind === "consume" ||
        useAction.kind === "drink" ||
        useAction.kind === "equip" ||
        useAction.kind === "till" ||
        useAction.kind === "plant" ||
        useAction.kind === "study" ||
        useAction.kind === "shear" ||
        useAction.kind === "fish"
      ) {
        return;
      }

      switch (useAction.kind) {
        case "melee": {
          if (now < meleeReadyAtMs) {
            return;
          }
          const strike_id: MeleeStrikeId =
            heldAbility?.kind === "melee_strike"
              ? heldAbility.strike_id
              : (useAction.strike_id ?? DEFAULT_MELEE_STRIKE_ID);
          meleeReadyAtMs =
            now + resolveMeleeStrike(strike_id, skills).cooldown_seconds * 1000;
          // Each strike has its own animation and sound: a slash, a lunge,
          // a spin, a leap and a slam
          const animation = getStrikeAnimation(strike_id);
          useLocalPlayerCombatStore
            .getState()
            .triggerAction(animation.clip_id, animation.duration_seconds * 1000);
          playSoundEffect(animation.sound);
          connection.meleeAttack({
            type: "meleeAttack",
            uid,
            yaw,
            inventory_slot: equippedSlot,
            strike_id,
            timestamp: Date.now(),
          });
          return;
        }

        case "spell": {
          castSpell(
            getSpellDefinition(
              heldAbility?.kind === "spell" ? heldAbility.spell_id : useAction.spell_id,
            ),
          );
          return;
        }

        default: {
          const _exhaustive: never = useAction;
          void _exhaustive;
        }
      }
    }

    // Letting go of the "attack" hand abandons the break in progress, or
    // looses the drawn bow
    function release(): void {
      mining.end();
      bow.release();
      mapEditor.release();
    }

    function onMouseDown(event: MouseEvent): void {
      if (event.button !== 0 && event.button !== 2) {
        return;
      }
      // The first click acquires pointer lock; only locked clicks attack
      // (the touch controls press through the returned actions instead)
      if (!usePointerLockStore.getState().locked) {
        return;
      }
      press(event.button === 2 ? 2 : 0);
    }

    function onMouseUp(event: MouseEvent): void {
      if (event.button === 0) {
        release();
      }
    }

    // While pointer-locked, right click is the use action, and with the
    // touch controls on a long press on the canvas is the start of a look;
    // keep the browser context menu from swallowing either.
    function onContextMenu(event: MouseEvent): void {
      if (isAimEngaged()) {
        event.preventDefault();
      }
    }

    actionsRef.current = {
      pressPrimary: (): void => press(0),
      releasePrimary: release,
      pressSecondary: (): void => press(2),
    };
    window.addEventListener("mousedown", onMouseDown);
    window.addEventListener("mouseup", onMouseUp);
    window.addEventListener("contextmenu", onContextMenu);
    return function unsubscribe(): void {
      actionsRef.current = null;
      window.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("mouseup", onMouseUp);
      window.removeEventListener("contextmenu", onContextMenu);
      mining.dispose();
      bow.dispose();
      mapEditor.dispose();
    };
  }, [connectionRef, uid, toast]);

  return useMemo<IGameActions>(
    () => ({
      pressPrimary: (): void => actionsRef.current?.pressPrimary(),
      releasePrimary: (): void => actionsRef.current?.releasePrimary(),
      pressSecondary: (): void => actionsRef.current?.pressSecondary(),
    }),
    [],
  );
}
