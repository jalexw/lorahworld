---
name: inventory-and-items
description: Lorahworld's items and inventory — the item type registry (ids, icons, use actions, stack sizes), food and the health regeneration it starts, the server-authoritative inventory and its slot operations, the inventory log and inventoryUpdated snapshots, dropped items (block drops, throwing, pickup, expiry), the hotbar and the inventory menu, held item 3D models and grip, and the pocket-swap equip animation and sound. Use when the user mentions items, an item type, food, eating, berries, health regeneration, the inventory, the hotbar, slots or stacks, equipping, dropping or picking up items, drop tables, held item models, or the equip swap animation.
---

# Inventory & items

Shared code: `packages/lorahworld-common/src/Inventory/` (`@lorahworld/common/Inventory`).

| File | Role |
| --- | --- |
| `ItemTypeId.ts` | Ids: `tree_stick` (melee), `stone_axe` (melee *and* a tool: chops wood 4×, foliage 2× — admin `/item` only for now, like the staves), `fire_staff` / `water_staff` / `wind_staff` / `earth_staff` (spell foci, one per elemental school), `healing_staff` (the life-magic focus: left click casts the healing orb, right click the self-mend), the block items `dirt_block` … `portal_block`, `tall_grass`, the flowers `flower`, `rose`, `tulip`, `sunflower`, `daisy`, `bluebell` (grouped in `flower-item-types.ts`), `stones`, `bush`, `berry_bush`, the climate blocks `snow_block`, `ice_block`, `gravel_block`, `cactus`, `dead_bush`, the logs `pine_log`, `acacia_log`, `jungle_log`, `cherry_log`, `dead_log`, the leaves `pine_leaves`, `acacia_leaves`, `jungle_leaves`, `cherry_leaves`, the birch's `birch_log` / `birch_leaves`, the boulder rock `mossy_stone_block` / `sandstone_block`, the undergrowth `fern` and `mushroom` (grouped in `undergrowth-item-types.ts`), and the food `berries`. |
| `item-type-registry.ts`, `ItemTypeDefinition.ts` | `ITEM_TYPES`: display name, description, pixel-art `icon_path` under the client's `public/`, `use_action`, `max_stack_size` (tools 1, blocks and food 64), and for tools an optional `mining_speed` (multiplier per block material — `STONE_AXE_MINING_SPEED`). Food tuning (`BERRIES_HEAL_AMOUNT`, `BERRIES_HEAL_DURATION_SECONDS`) lives here too. |
| `block-breaking.ts` | `getBlockBreakSeconds` / `getBlockBreakTicks` / `getMiningSpeedMultiplier`: a block's hardness divided by the held item's mining speed for its material (see the `voxel-blocks` skill, "Hardness and breaking"). |
| `ItemUseAction.ts` | `{ kind: "melee" }` \| `{ kind: "spell", spell_id, secondary_spell_id? }` (the optional second spell is cast on right click — the "use" hand — which is where a self-cast belongs) \| `{ kind: "place_block", block_type }` \| `{ kind: "consume", heal_amount, heal_duration_seconds }` — what using the item does; the combat controls dispatch on this, never on the item id. |
| `InventoryCapacity.ts` | `HOTBAR_SLOT_COUNT` (10), `INVENTORY_CAPACITY` (40 = hotbar row + three backpack rows; the hotbar is the first ten slots of one inventory). |
| `IInventory.ts`, `IInventoryItem.ts`, `InventoryItemSchema.ts`, `createInventoryItem.ts` | An item is a *stack* with `quantity`. |
| `inventory-slots.ts` | Every slot operation both sides share (unit tested): `addItemToInventory` (tops up matching stacks hotbar-first, reports what did not fit), `moveInventoryItem` (move / merge / swap), `removeFromInventorySlot` (splits partial takes). |
| `InventoryLogEntry.ts` | The inventory log drained per tick. |
| `block-drops.ts` | Drop tables: every block drops a block item back — itself, or per `BLOCK_DROP_REPLACEMENTS` a substitute (a berry bush drops `berries`, `BERRY_BUSH_BERRY_DROP_RANGE` = 1–4 rolled uniformly, plus the bare `bush`, so berries are a finite world resource rather than farmed by replanting); leaves additionally shed a `tree_stick` a quarter of the time. Quantities are a number or an inclusive `[min, max]` (`blockDropQuantityRange`). The staves and the `berry_bush` item have no drop source (admin `/item` command). |
| `DroppedItem.ts` | Dropped item tuning (pickup radius/delays, lifetime, gravity, pop/throw speeds, rest/friction, the `DEATH_DROP_*` pop and delay of a killed player's stacks) and the `dropped_items` state schema. |
| `equipment.ts` | `isEquipmentItemType`: gear (the `melee` and `spell` use actions — weapons, tools, spell foci) versus resources (blocks, food, anything without a use action), derived from the registry so a new staff or tool is gear for free. |
| `death-drops.ts` | `selectInventorySlotsDroppedOnDeath(slots, rule)`: the occupied slots a world's `inventory_on_death` rule spills (none / all / the resources). Pure. |
| `../GameState/simulation/apply-death-drops.ts` | `dropInventoryOnDeath`: turns those slots into drops popping out of the body — see "Death" below. |
| `../GameState/simulation/apply-inventory-actions.ts` | `moveInventoryItem` / `dropInventoryItem` resolution. |
| `../GameState/simulation/apply-consume-item.ts` | `consumeInventoryItem` resolution (`resolveConsumeInventoryItem`) and the per-tick `regeneratePlayerHealth` step — see "Food" below. |
| `../GameState/simulation/dropped-items.ts` | `simulateDroppedItems` (gravity to the shared ground sampler — terrain + solid blocks —, friction to rest, expiry; only moved drops are logged) and `collectDroppedItems` (drops past `pickup_ready_tick` go to living players within `DROPPED_ITEM_PICKUP_RADIUS`; partial fits shrink the drop). |
| `../tests/giveInventoryItem.ts` | Test helper for seeding an inventory. |

Tests: `Inventory/*.test.ts`, `GameState/DroppedItems.test.ts`,
`GameState/ConsumeItems.test.ts`,
`apps/lorahworld-server/src/game-loop/GameTickItems.test.ts`.

## Food and health regeneration

Eating is the `consume` use action. Right click with food equipped sends
`consumeInventoryItem` (slot + timestamp; uid stamped by the server), a
discrete action-queue input like a drop. `resolveConsumeInventoryItem`
takes one from the stack and writes a `health_regen` record
(`{ remaining, per_tick }`, `ServerPlayerState.ts`) onto the player: the
item's `heal_amount` spread evenly over `heal_duration_seconds` of ticks.
It is ignored — the food kept — for dead players, non-food slots, and a
player already at full health. Eating again while an effect runs *stacks*:
the amounts add and the faster rate wins (`stackHealthRegen`), so nothing
is wasted and nothing heals in one gulp. `regenerateHealth()` in the
builder (called by the tick right after `regenerateMana`) pays the effect
out per living player, capped at `max_health`; healing that would overflow
is forfeited with the effect, and a respawn's fresh player state carries no
effect. The tick's `playerStateUpdated` carries `health_regen_remaining`
while an effect runs; the HUD health bar (`hud/health-bar.ts`,
`PlayerInfoPanel.tsx`) draws a pulsing ghost ahead of the fill for it. The
client plays the `eat_food` sound and the `casting` one-shot on a bite and
paces bites locally; the server is the authority on everything else.

## The inventory is server-authoritative

`player_inventories` (uid → `{ slots }`) in the game state is written on
`joinGame` from the character's persisted state (see "Persistence across
leave and join" below) — a character that has never played spawns with
empty pockets and everything comes from the world — and dropped on leave,
after being snapshotted for persistence. The builder logs *what* changed; `post-tick-broadcast.ts`
reads the final inventory out of state and unicasts one `inventoryUpdated`
snapshot per changed inventory to its owner's room. The client store
(`game/stores/useInventoryStore.ts`) mirrors the latest snapshot plus the
locally selected hotbar slot — there is no optimistic inventory edit.
`placeBlock` names the equipped `inventory_slot`; `apply-block-edit.ts`
refuses placement unless that slot's item places the requested block type
and takes one on success.

Drops: breaking a block pops its drops out of the cell with scatter;
`dropInventoryItem` (Q drops one of the equipped item; the menu drops one or
a picked stack) throws forward from chest height. Broadcast through
`droppedItemUpdated` (also the catch-up snapshot for joining players) and
`droppedItemRemoved` (naming who picked it up, or expired). Client:
`game/stores/useDroppedItemsStore.ts`, `game/world/items/DroppedItemsRenderer.tsx`
(the item's held model hovering and spinning; dead-reckoned while flying,
pinned once resting).

## Death

What a killed player's pockets do is a per-world rule, `inventory_on_death`
(`WorldDefinition.ts`: `keep_all`, the default and how every world always
behaved; `drop_all`; `keep_equipment` — resources spill out, gear stays).
The rule lives in the world's `worlds` row and game state and is switched
live by the admin `/ondeath` (plumbing in the `worlds-and-admin` skill).
The spill itself happens the moment the killing blow lands, whatever dealt
it: `damagePlayer` (a swing, a spell, a mob, a projectile) and
`resolveSuicide` fire the optional `onPlayerKilled` hook on
`IApplyDamageOpts` (`combat-simulation-opts.ts`) right after recording
`player_last_death`, and the builder's `combatSimulationOpts()` wires it to
`spillInventoryOnDeath` → `dropInventoryOnDeath` (`apply-death-drops.ts`):
`selectInventorySlotsDroppedOnDeath` picks the slots, each occupied one
becomes a single drop of the whole stack (`spawnDroppedItem` with
`origin: "death"`, `dropped_by_uid` the victim) popping out of the body at
`DEATH_DROP_RELEASE_HEIGHT` (scaled by character height) with
`DEATH_DROP_POP_SPEED` / `DEATH_DROP_SCATTER_SPEED`, collectable by anyone
after `DEATH_DROP_PICKUP_DELAY_SECONDS`, and the emptied slots go out as
one `inventoryUpdated`. Doing it on the blow rather than in a per-tick pass
means the body is still where it fell, no respawn can have intervened, and
a dead player is never spilled twice (the damage helper ignores corpses).
The dead player's persisted snapshot (below) is therefore post-spill, and a
respawn brings nothing back. Tests: `Inventory/death-drops.test.ts`,
`GameState/InventoryOnDeath.test.ts`,
`apps/lorahworld-server/src/game-loop/GameTickDeathDrops.test.ts`.

## Persistence across leave and join

A character keeps their inventory, stat block, vitals and position across a
leave and a rejoin, a world swap, and a server restart. Shared shape:
`player/persisted-character-state.ts` (`PersistedCharacterState`:
`inventory`, `stats`, `vitals: { health, mana } | null`,
`location: { world_id, position } | null` — both null when the character
was dead or mid-respawn on the way out, so they come back as a fresh spawn
with their things). Pure halves in `GameState/player-persistence.ts`:
`snapshotPlayerState` (what `leaveGame` records before deleting the player,
drained by `drainPlayerStateSnapshots`), `snapshotAllPlayerStates` (the
worker calls it on the state the loop stops on, so a world deletion or a
graceful shutdown saves everyone still inside), and `restoreJoinRecords`
(what `joinGame` writes: the inventory and stats as saved, plus a
`player_resume_states[uid]` record — `GameState/PlayerResumeState.ts` —
that the first spawn consumes: `schedulePlayerSpawn` spawns at the saved
position when the location's `world_id` is this world, and
`spawnPlayerFromSchedule` restores the vitals capped at the maximums). The
server side (table `character_states`, the `persistPlayerStates` worker
message, the join waiting for the previous world's save) is in the
`game-server` skill. Tests: `GameState/PlayerPersistence.test.ts`,
`apps/lorahworld-server/src/game-loop/GameTickPlayerPersistence.test.ts`.

## Client HUD (`apps/lorahworld-client/src/game/`)

| File | Role |
| --- | --- |
| `hud/Hotbar.tsx`, `hud/inventory/ItemSlotContents.tsx` | First row of slots with icons and stack counts. |
| `controls/useHotbarKeyBindings.ts` | 1-9/0 (or click) equip a slot. |
| `hud/inventory/InventoryDialog.tsx` | The I-key menu (`useInventoryOpenStore` + `controls/useInventoryKeyBindings.ts`; frees the pointer lock, pauses hotbar/chat/combat/movement, Escape closes it like the chat). A grid of `InventoryMenuPanel`s: the "Character" sheet (`InventoryStatsPanel.tsx`) beside "Items" (`InventorySlotGrid.tsx`, backpack rows over the hotbar row). |
| `hud/inventory/inventory-menu-selection.ts` | Pure click-to-move: pick up on the first click, `moveInventoryItem` on the second; footer "Drop one" / "Drop stack". |
| `hooks/useHandleInventoryEvents.ts` | Applies `inventoryUpdated` / dropped item events. |

## Held item models (`game/items/`)

Each item type registers an R3F model (grip at origin, length along +Y):
`TreeStickModel.tsx`, `StoneAxeModel.tsx`, `FireStaffModel.tsx`, `WaterStaffModel.tsx`, `WindStaffModel.tsx`, `EarthStaffModel.tsx`, `HealingStaffModel.tsx`,
`BlockItemModel.tsx` (every block item, bushes included), `BerriesModel.tsx`; `HeldItemModel.tsx` picks by item type and
`HeldItemGrip.ts` holds the per-type grip (`getHeldItemGrip`): the item's
`forward_tilt_radians` from vertical at rest, plus the third-person **carry
pose** — `shoulder_raise_radians` and `elbow_bend_radians` the weapon arm
holds the item out with (the five staves share `STAFF_CARRY_POSE` and the
melee tools `MELEE_TOOL_CARRY_POSE`, so swapping between them does not move the arm; blocks and food use
the default with the arm hanging). Tune how an item is held there. The
equipped item is attached to the hand joint inside the animated arm rig
(`SwappableHeldItem.tsx`, mounted by `CharacterModel/Arm.tsx`, so the
character editor preview gets it too), and in first person by
`FirstPersonHeldItem.tsx` (see `character-and-camera`). Held items are not
yet synced to other clients.

**The carry pose.** `Arm.tsx` wraps each animated arm group in an
unanimated "carry" group that the clips never target; the pure
`heldItemCarryPose.ts` (unit tested) turns the grip into rotations for the
shoulder group, the elbow group, and a third group at the hand that rotates
the item back so it keeps its configured tilt however far the arm is raised.
`useHeldItemCarryPose` eases the three every frame (`HELD_ITEM_CARRY_POSE_EASE_SECONDS`),
so equipping a staff raises the arm over the draw half of the pocket swap.
Clips compose on top of it — the walk swing carries the item — except those
with `carriesHeldItem: false` (`AnimationClipConfig`: jumping, attacking,
casting), whose share of the mixer's blend `useCharacterAnimations` reports
as `heldItemCarryWeight`; `CharacterModel` takes it as
`heldItemCarryWeightRef` and the pose fades out with the crossfade so a
swing or a cast plays from the rig's rest pose exactly as authored.

**The pocket swap.** Changing the held item never pops the model: the pure
`heldItemSwap.ts` (unit tested) times a *stow* to the midpoint handoff and a
*draw* after it, pose shaped by `|cos(progress·π)|`; `beginHeldItemSwap`
starts from the top when something is held, straight at the handoff when the
hand is empty, and from the currently visible size when a swap interrupts
another. `useHeldItemSwapAnimation(itemTypeId)` runs it per frame and returns
the item type to *show* (lagging the request by the stow half) plus a group
ref it drives. The `equip_swap` sound is wired once at the inventory level
(`game/hooks/useHeldItemSwapSound.ts`, mounted by `GameLogicProvider`) rather
than in the hook, because both hands run the hook and the third-person rig
stays mounted under the first-person view model.

## Adding an item

1. Add the id to `ItemTypeId.ts` and its `ITEM_TYPES` entry (name, description, icon under `public/items` or `public/spells`, `use_action`, `max_stack_size` — `BULK_ITEM_MAX_STACK_SIZE` / `TOOL_ITEM_MAX_STACK_SIZE` from `stack-sizes.ts` — and `mining_speed` if it is a tool — a melee item with a `mining_speed` mines when aimed at a block and swings otherwise). The flower items are grouped in `flower-item-types.ts` (`FLOWER_ITEM_TYPES`, spread into `ITEM_TYPES`), the fern and mushroom in `undergrowth-item-types.ts` (`UNDERGROWTH_ITEM_TYPES`). Icons derived from a sprite recipe (the decorations, the stone axe) are rendered by `scripts/render-item-icons.ts`.
2. Add its model in `game/items/` and register it in `HeldItemModel.tsx` (block items reuse `BlockItemModel`); add a grip (tilt and carry pose) in `HeldItemGrip.ts` if the default carry does not suit it.
3. Give it a source: a drop table entry in `block-drops.ts`, or it stays admin-only via `/item`. For food, set `use_action: { kind: "consume", ... }` and nothing else is needed: the controls, server resolution, HUD and wiki all dispatch on the action.
4. `/docs/items` documents it from the registry; the character editor's "Held item" selector previews it automatically.
