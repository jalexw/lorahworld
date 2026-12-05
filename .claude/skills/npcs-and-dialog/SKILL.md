---
name: npcs-and-dialog
description: Lorahworld's NPCs and dialog — the NPC type registry (who each is, their look on the player character rig, outfit and held item, their dialog), dialog trees as data (nodes the NPC says, replies the player picks, entries and replies gated on the player's tutorial step or what they carry, replies that finish a tutorial step or hand over items), NPCs standing in a world (`state.npcs`, the tutorial vale's people), the server-walked conversation (`talkToNpc`, `chooseDialogOption`, `npcDialog`, `npcsInWorld`, talking reach), and the client — the NPC renderer (name tag, the gold "!" quest marker, turning to look at a player), talking to the NPC under the crosshair (right click / touch Use / a gamepad's left trigger), the crosshair hint, the dialog panel (number keys, a gamepad's D-pad, Escape, handing the mouse back) and the wiki's People page. Use when the user mentions NPCs, villagers, characters to talk to, dialog or dialogue, conversations, quest givers, quest markers, the "!" or "?" over someone's head, Wren, Elder Maren, Captain Brannoc, Ilsa the seer, Pip, Old Tobin, the village elder, hunter, farmer, innkeeper or watch captain, adding an NPC or a line of dialog, or a reply that gives an item, advances the tutorial or starts or hands in a quest. Villages and quests themselves are the `villages-and-quests` skill.
---

# NPCs and dialog

People standing in a world to talk to. Shared code:
`packages/lorahworld-common/src/Npcs/` (`@lorahworld/common/Npcs`) and
`GameState/simulation/npcs/`. The tutorial vale posts its people as it
boots (see the `tutorial` skill for its story and steps); the overworld's
villagers — the village elder, hunter, farmer, innkeeper and watch captain,
whose dialogs are built from the quests they give — come out as players
near their village (see `villages-and-quests`).

## The registry (`Npcs/`)

- `NpcTypeId.ts` — `npcTypeIds` (they travel on the wire).
- `NpcTypeDefinition.ts` — `INpcTypeDefinition`: `display_name`, `title`
  (under the name), `description` (the wiki), `appearance` (a
  `PlayerAppearanceDefinition` — NPCs are drawn on the player character
  rig), `equipment` (an `EquipmentLoadout`, usually
  `createStarterLoadout(appearance)` with slots swapped — any wearable,
  tinted like a player's), optional `held_item_type_id` (the same held-item
  models players carry), and `dialog`.
- `npc-types/<id>.ts` — one file per NPC; `dialogs/<id>.ts` — their tree.
  `registry.ts` — `NPC_TYPES`, `getNpcTypeDefinition`, `listNpcTypes`.
- `ServerNpcState.ts` — an NPC in a world: `npc_id` (lower-case, unique in
  the world), `npc_type_id`, `position` (feet), `facing_yaw`.
- `npc-reach.ts` — `NPC_TALK_REACH` (4.5, horizontal, feet to feet) and
  `NPC_TALK_VERTICAL_REACH`; `isWithinNpcTalkReach`.
- `npc-body.ts` — `getNpcBody`: the upright cylinder the client aims at
  (standing height, hitbox radius), from the appearance like a player's.

Adding an NPC: an id, a file in `npc-types/`, their dialog in `dialogs/`,
an entry in `registry.ts` — and a place in a world (for the vale,
`Tutorial/valley/valley-npcs.ts`). `Npcs.test.ts` checks every look parses,
every worn item fits its slot, and every dialog holds together.

## Dialog trees (`Npcs/dialog/`)

`DialogDefinition.ts`: a dialog is `entries` (tried in order — the talk
begins at the first whose `when` holds; the last has none) and `nodes` (id
→ `{ lines, choices }`). `lines` are what the NPC says, a paragraph each,
`{name}` the player's character name (`fillDialogText`). A choice is the
player's reply: `text`, `next` (a node id, or null to end the talk),
optional `when` and `actions`.

- **Conditions** (`TDialogCondition`): `tutorial_step` (the player is in
  the tutorial on one of `step_ids`), `lacks_item` (carries none),
  `quest_status` (a quest stands at one of `statuses` for them).
  Evaluated by `dialog-conditions.ts` against an `IDialogContext`
  (`dialogEntryNodeId`, `availableDialogChoices`).
- **Actions** (`TDialogAction`): `finish_tutorial_step` (see below),
  `give_items` (topped up: only what the player lacks, so talking twice
  gives nothing twice — `GameState/simulation/top-up-items.ts`), and
  `start_quest` / `complete_quest` / `abandon_quest` (see
  `villages-and-quests`; a quest giver's dialog is `buildQuestGiverDialog`).
- Rules the tests enforce: every node has 1–`MAX_DIALOG_CHOICES` (16)
  replies, never more than `MAX_OFFERED_DIALOG_CHOICES` (6) offered at once
  in any circumstance its conditions see, and at least one without a
  `when`; every `next` exists; every node is reachable; an NPC's replies
  only finish *their own* talk steps and run quest actions only for their
  own quests; every talk step can be finished by talking from its step's
  entry; every quest can be taken on when available and handed in when
  ready, and not otherwise.

## Conversations (server; `GameState/simulation/npcs/`)

The server alone walks a conversation (`state.npc_conversations`: uid →
`{ npc_id, node_id }`):

- `talkToNpc` (`TalkToNpcRequest`) → `resolveTalkToNpc`: a living player who
  interacts (not a spectator — both events are in
  `WORLD_INTERACTION_INPUT_TYPES`) within reach of an NPC of the world
  begins (or restarts) a talk at the entry node.
- `chooseDialogOption` (`ChooseDialogOptionRequest`: `npc_id`, `node_id`,
  `choice` index) → `resolveChooseDialogOption`: only for the node shown
  and a reply offered; runs its actions (`npc-dialog-actions.ts`), then
  shows `next` or ends the talk. Out of earshot (or dead) ends it.
- Each change logs a `TNpcDialogLogEntry` (`builder.drainNpcLog()`, drained
  after the inputs in `game-tick.ts`) → `npcDialog` to that player alone
  (`game-loop/post-tick-broadcast/broadcast-npcs.ts`): `node_id` and the offered `choices`, or
  `node_id: null` once over. Leaving forgets the talk.
- `npcsInWorld` (every NPC of the world) goes to each arriving player
  (`greetNpcArrival`, in the post-tick broadcast's join pass), and to
  everyone whenever the world's NPCs change (an `npcsChanged` log entry:
  villagers coming out or going home — the client replaces its list).
- `finish_tutorial_step` calls `finishTutorialStepThrough`
  (`simulation/tutorial/tutorial-finish-through.ts`): finishes that step — and any
  talk or reach steps before it the player skipped — handing out grants
  and completion lines; nothing past it, or across a defeat step.

## Client

| File | Role |
| --- | --- |
| `game/hooks/useHandleNpcEvents.ts` | `npcsInWorld` → `stores/useNpcsStore.ts`; `npcDialog` → `stores/useNpcDialogStore.ts` (a node opens the panel and frees the mouse; null closes it). Both cleared with the world-scoped stores. |
| `game/world/npcs/` | `NpcsRenderer` (in `scene.tsx`) → `NpcCharacter`: `CharacterModel` + `MobRigAnimator` idling, name tag and quest marker as canvas-drawn sprites (`npc-tag-textures.ts`, no font files) that keep their on-screen size within `NPC_TAG_FULL_SIZE_DISTANCE` of the camera (`game/npcs/npc-tag-scale.ts` — up close they would fill the screen), turning to look at the local player within `NPC_LOOK_AT_PLAYER_RADIUS` (`game/npcs/npc-facing.ts`, cosmetic). |
| `game/npcs/npc-quest-marker.ts` | `npcMarker`: the NPC the player's tutorial step (`talk` goal) waits on, and a villager with a quest on offer, wear the gold "!"; one waiting for a quest that is done a gold "?". |
| `game/npcs/npc-aim.ts`, `npc-controls.ts` | `pickAimedNpc`: the nearest NPC body the crosshair's sight line (`computeAimSight` in `world/blocks/aimed-block-target.ts`) passes through, within reach and before the first block. `talkToAimedNpc` runs first in the right click / touch Use path (`useCombatControls`), ahead of chests and stations. |
| `game/hud/chest/ChestTargetHint.tsx` + `game/npcs/npc-target-hint.ts` | "Elder Maren — Right click to talk" (or "Tap Use to talk") under the crosshair. |
| `game/hud/npcs/NpcDialogPanel.tsx` + `game/npcs/npc-dialog-view.ts` | The panel along the bottom: headshot, name, title, lines, numbered replies (click, tap, or 1–6; with a gamepad the D-pad moves the store's `highlighted` reply and its confirm button picks it — `GAMEPAD_DIALOG_BINDINGS`, see `gamepad-controls`). Replies go through `game/npcs/npc-reply.ts` (`chooseNpcReply`, `chooseHighlightedNpcReply`): one ending the talk closes it at once and takes the pointer lock back (`controls/game-canvas-pointer-lock.ts`; not while a pad plays); Escape or a pad's back button walks away. It is a menu dialog (`stores/menu-dialogs.ts`: `npcDialog`), so the controls pause. |
| `game/hooks/useExposeGameDebugHandle.ts` | `getNpcs()`, `getAimedNpcId()`, `getNpcDialog()` for scripted drives. |
| `app/docs/people/` + `components/docs/npc-wiki-stats.ts` | The wiki's People page (`/docs/people`): every NPC, where they stand, what they wear, hold and give, and the step that leads to them. |

NPCs are not solid (players walk through them, as through each other) and
nobody's target: blows, arrows and spells pass them by.

## Driving it in a headless browser

Movement under software rendering is coarse (one slow frame runs many
physics steps), so walk up in short taps and poll `getAimedNpcId()` rather
than distance; aim in first person (the over-the-shoulder sight line passes
beside an NPC you stand inside). Press the right button with
`mouse.down({ button: "right" })`, wait, then `mouse.up` — an instant
`mouse.click` was not always seen.

## Tests

Common `Npcs/Npcs.test.ts` (registry, every tree), `GameState/NpcDialog.test.ts`
(the engine: entries, replies, reach, gifts once, leaving) and
`tests/npc-dialog-helpers.ts` (`standBesideNpc`, `talkThrough` — pick
replies by their words); server `game-loop/GameTickTutorial.test.ts`
(talking through ticks) and `setup-connection-handlers.test.ts`; client
`game/npcs/*.test.ts`, `stores/menu-dialogs.test.ts`,
`components/docs/npc-wiki-stats.test.ts`.
