---
name: social
description: Lorahworld's social features — parties (players banding together, up to five: invitations that form a party around the inviter and lapse, accepting and declining, leaving, the leader removing members and handing on the lead, away members keeping their place; the `PartyBook` and `PartyController` on the game server's main thread, the acknowledged `inviteToParty` / `answerPartyInvite` / `leaveParty` / `removeFromParty` / `promotePartyLeader` / `sendPartyMessage` requests and the `partyUpdated` / `partyNotice` / `partyMessage` events, each world told its players' parties with `setPlayerParty`; what a party shares — auras and party heals, slay quest kills, no friendly fire; party chat `/p`, `/party`, `/invite`, the HUD's party frames and invitation card, the Players dialog's party section and Invite buttons on O, party members' framed health bars and map dots), whispers (private messages between two playing players: the acknowledged `sendPrivateMessage` resolved on the main thread, `privateMessage` delivered to every connection of both players and nobody else, the chat's `/msg` with its aliases and multi-word name matching, `/r` answering the conversation in hand, Tab name completion in the chat inputs, the whisper chime), the live server player list (`serverPlayerList` re-sent to every socket shortly after anyone connects, joins or leaves a world, or disconnects — debounced by `ServerPlayerListBroadcaster`; each player's world, withheld for unseen spectators; the connection-wide `useServerPlayerListStore`; the lobby list, the in-game list peeked at by holding Tab and the touch menu's Players dialog with Whisper buttons), and emotes (the emote registry in `@lorahworld/common/Emotes`, the `playEmote` world input checked by the game loop — alive, visible, a one-second cooldown — and announced to the world as `playerEmoted` with the performer's facing; each emote's keyframe clip on the character rig, played for local and remote players alike, turned to that facing while they stand still and broken off by moving; the emote menu on G and the touch menu, `/emote` and a command per emote, and the chat line onlookers within sight read). Use when the user mentions parties, groups, a party or group chat, inviting someone, /party, /invite, /p, party frames, a party leader, sharing buffs or auras with a party, friendly fire between party members, shared quest kills, whispers, private or direct messages, /msg, /w, /tell, /r, replying, DMs, the player list, who is online, the Tab list, the lobby's player list, emotes, gestures, waving, bowing, cheering, clapping, pointing, shrugging, dancing, sitting down, the emote wheel or menu, /emote, which way an emoting character faces, or adding an emote.
---

# Social: parties, whispers, the player list and emotes

Four features that share little but the chat. None of them is persisted:
parties live in the game server's memory (a restart breaks them up),
whispers are relayed, the player list is rebuilt from the connected
sockets, and an emote lives only in the clients that saw it (and in the
world's cooldown record).

## Parties

**Rules and views** (`packages/lorahworld-common/src/Parties/`):
`party-rules.ts` (`MAX_PARTY_SIZE` = 5, the invitations out counted;
`PARTY_INVITE_TTL_MS` = 60 s; `PARTY_OFFLINE_GRACE_MS` = 2 min an away
member keeps their place; `PARTY_SHARE_RADIUS` = 48 blocks for shared
kills), `PartyView.ts` (what the server sends: `PartyPlayer`,
`PartyMemberView` — its `world` only while online and seen —, `PartyView`,
`PartyInviteView`) and `PartyNotice.ts` (the notice kinds and
`describePartyNotice(notice, self_uid)`, each reader's chat line: "You
joined the party." / "Wren joined the party.").

**Wire** (`SocketEvents/`): acknowledged requests `inviteToParty` (`{ to }`,
a character name in any case; answered `{ ok, to }`), `answerPartyInvite`
(`{ party_id, accept }`), `leaveParty`, `removeFromParty` and
`promotePartyLeader` (`{ uid }`), `sendPartyMessage` (`{ message }`) —
`PartyCommandResponse` `{ ok: true } | { ok: false, reason }` — and
`queryParty`; events `partyUpdated` (`{ party, invites }`: where the player
stands), `partyNotice` and `partyMessage` (`{ party_id, from, message }`).

**Server** (`packages/lorahworld-game-server/src/parties/`, on the main
thread: parties span worlds, like whispers):
- `PartyBook.ts` — pure bookkeeping, the clock and party ids handed in
  (`party-book-state.ts`, `party-book-presence.ts` for away / back /
  renames / deadlines, `party-book-types.ts`, `party-refusals.ts`): a
  player in no party who invites forms one and leads it (`formed` stays
  false until someone joins, so a lone invitation lapsing breaks it up
  quietly); any member invites; a player in a party cannot be invited, nor
  accept another's invitation; joining withdraws their other invitations;
  the leader alone removes and promotes; the lead passes to the first
  member not away; a party with one member and no invitation out breaks
  up. Every change returns `IPartyBookChanges` — the notices and whom
  they are for, whose views changed, whose membership changed — and every
  rule is in `PartyBook.test.ts`.
- `PartyController.ts` — tells everyone what a change did: each changed
  membership to the worlds (`WorldManager.setPlayerParty`), the notices
  to every socket of the players named, a `partyUpdated` to each player
  whose view changed (cached per player; nothing sent for an empty first
  view), party chat (`say`, to every socket of every member). A player's
  last socket closing marks them away (`onSocketDisconnected`), a new one
  back (`onSocketConnected`); names and worlds catch up
  `PARTY_REFRESH_DELAY_MS` after `onPlayersChanged`; one timer waits for
  the next deadline (an invitation lapsing, an away member dropped). An
  unseen game mode's world is withheld (`worldOf`).
- `socket-handlers/party/` — one handler per event through
  `party-command.ts`'s `createPartyCommandHandler` (the schema, the uid,
  the acknowledgement); `queryParty` answers with `sendStateTo`.
  `create-game-server.ts` builds the controller, lets WorldManager ask
  `getPlayerPartyId` when a player joins a world (the server sets the
  join's `WorldJoinRequest.party_id`; a client never can) and disposes it
  on shutdown; `session/disconnect.ts` and `setup-connection-handlers.ts`
  call its socket hooks.

**In the worlds** (`GameState/simulation/parties.ts`): a world only knows
`player_parties` (uid → party id), set as a player joins, cleared as they
leave, and changed by the `setPlayerParty` admin world command riding the
action queue (`WorldHandle` → world worker → `GameLoop.setPlayerParty` →
`process-inputs.ts` → `applySetPlayerParty`). It is read by
`arePlayersInSameParty` and `listPartyMembersNear` for what a party shares:
- auras and party heals (`spell-buff-effects.ts` `listPlayersInAura`): an
  `aura_buff` / `aura_heal` spell reaches the caster and their party in its
  radius, and nobody else — cast in no party, the caster alone (`magic`);
- no friendly fire: `canSourceHarmPlayer` (`apply-set-pvp.ts`) refuses a
  party member's damage even with PvP on, melee (`apply-melee-attack.ts`)
  passes over them and player-owned projectiles fly through them
  (`simulate-projectiles.ts`) (`combat-and-mobs`);
- kills toward slay quests (`quests/quest-credit.ts`
  `creditPartyQuestKill`): for the killer and every member within
  `PARTY_SHARE_RADIUS` of them in the world (`villages-and-quests`).

**Client**:
- `usePartyStore` (connection-scoped), kept by `GameServerPartyWatcher` →
  `useHandlePartyEvents` (mounted beside the other watchers in
  `game-server-connection-providers.tsx` and `OfflineGameSession`): one
  `queryParty`, then each `partyUpdated`. Notices and messages go into the
  chat as the `party_notice` and `party` kinds of `useChatStore`, drawn
  green after `PARTY_MESSAGE_PREFIX` by `ChatOverlay` and
  `ChatPanelMessageLine`; an invitation and another member's message chime
  like a whisper. An invitation's line ends with how to answer it from the
  input in use (`party/party-invite-answer.ts`): O at a keyboard (the
  card's buttons take a click only once Esc frees the mouse), the card on
  a touch screen, the game menu's Players on a gamepad.
- Requests: `GameServerConnection`'s `inviteToParty` … `sendPartyMessage`
  (`lib/game-server-connection/SocialRequests.ts`, each an `emitAcknowledged`),
  wrapped by `game/party/party-actions.ts`, which
  prints only refusals and failures (the notices say what happened; a
  decline says itself, as the decliner hears no notice), and
  `usePartyActions` for the buttons. Pure: `party-lookup.ts` (standing,
  names in any case, which invitation `/party accept [name]` means) and
  `party-roster.ts` (`/party`'s lines, a member's whereabouts).
- Commands: `party.ts` (`/party` — on its own or `list`, `invite`,
  `accept` / `join`, `decline`, `leave` / `quit`, `kick` / `remove`,
  `leader` / `promote`; anything else prints `PARTY_SUBCOMMAND_HELP`),
  `invite.ts` (`/invite`), `p.ts` (`/p`, `/pc`).
- HUD: `hud/party/PartyFrames.tsx` — every other member (the leader
  crowned) with their health and mana from `usePlayerStatesStore` while in
  the same world ("Fallen" while dead), else where they are or "away"; and
  each invitation with Accept / Decline (and, where those are out of
  reach, `partyInviteCardHint`'s line) — in the top-left corner, or under
  the quests with the touch controls. The Players dialog (O in
  `usePlayerListKeyBindings`, the touch menu, the game menu's Players
  button — a pad's way there) leads with `players/PartySection.tsx`
  (invitations, members, the leader's Make leader / Remove, Talk, Leave),
  and `PlayerListPanel`'s rows gain Invite (while the party has room) and
  Party / Invited badges (the Tab overlay shows the badges too).
- In the world: party members' overhead health bars framed in emerald
  (`BillboardHealthBar`'s `partyMember`), and emerald dots on the minimap
  and the map (`hud/map/draw-map-party-members.ts`, redrawn as a member
  moves half a block — `partyMemberPositionsKey`).
- Wiki: the Parties section of `/docs/social`.

Tests: `PartyBook.test.ts`, `local/Parties.test.ts` (end to end on the
in-process server), `GameState/Parties.test.ts`, `GameTickPvp.test.ts`,
the aura cases in `MagicSpells.test.ts` and `SpellKinds.test.ts`, and the
client's `commands/party.test.ts`, `party/party-lookup.test.ts` and
`map/map-party-members.test.ts`.

**Extending**: a new notice is a kind in `PartyNotice.ts` with its line in
`describePartyNotice`; a new request is the `socket-events` recipe plus a
`createPartyCommandHandler` entry and a `PartyBook` method returning
changes; anything else a party should share in a world asks
`arePlayersInSameParty` / `listPartyMembersNear`.

## Whispers (private messages)

**Wire** (`packages/lorahworld-common/src/SocketEvents/`):
`SendPrivateMessageRequest.ts` — `{ to, message }` (`to` a character name,
any case, or a uid; the message trimmed, 1–`CHAT_MESSAGE_MAX_LENGTH`), the
acknowledgement `{ ok: true, to: party } | { ok: false, reason }`, and
`PrivateMessageParty` (`{ uid, character_name }`);
`AnnouncePrivateMessageEvent.ts` — `privateMessage` `{ from, to, message }`.

**Server** (`socket-handlers/chat/sendPrivateMessage.ts`, main thread — no
world worker is involved): the sender must have joined a world
(`worlds.getSocketCharacter`, like chat), the recipient is
`worlds.findConnectedPlayer(to)` (players in a world only), and a whisper
to oneself is refused; the refusals are `PRIVATE_MESSAGE_REFUSALS`.
`deliverPrivateMessage` emits to every socket whose `data.uid` is the
sender's or the recipient's — their other tabs, lobby tabs included — never
to a room or `server.emit`. The log line names the two characters, never
the message.

**Client**:
- `game/hooks/useHandleChatMessageEvent.ts` (mounted for the whole
  connection by `GameServerChatWatcher`, so the lobby panel gets whispers
  too) turns each `privateMessage` into a chat line with
  `game/chat/whispers.ts` → `whisperFromEvent` (incoming / outgoing by
  `from.uid`), and plays the `whisper_received` chime
  (`game/audio/social-sound-effects.ts`, `playSoundEffectNow`) for an
  incoming one.
- `useChatStore`: the `whisper` kind (`whisper_direction`,
  `whisper_party`) and `reply_target` — the last party either way round,
  which `/r` answers. Both chat views draw it pink after
  `formatWhisperPrefix` ("From Wren:" / "To Wren:").
- Commands (`game/chat/chat-commands/commands/`): `msg.ts` (`/msg`,
  aliases `w`, `whisper`, `tell`, `pm`) splits its arguments with
  `parseWhisperArguments` — a quoted name as written, else the *longest*
  online character name the words start with (names can have spaces),
  else the first word; `reply.ts` (`/r`, `/reply`); both send through
  `send-whisper.ts`, which prints only refusals and failures (the line
  itself comes back as the server's echo).
- Tab in a chat input completes a name (`game/chat/name-completion.ts`,
  `useChatNameCompletion.ts`, used by `ChatOverlay` and the lobby's
  `GameServerChatPanel`): the longest end of the input that starts an
  online name, cycling on repeated Tabs.

## The live player list

**Server**: `socket-handlers/server-info/buildServerPlayerList.ts` lists
every authenticated user once — a playing socket contributes its character
and `world` (omitted when the player's game mode is not `visible`), a lobby
socket a bare uid. `ServerPlayerListBroadcaster.ts` re-sends the whole list
to every socket `SERVER_PLAYER_LIST_BROADCAST_DELAY_MS` after a change,
coalescing bursts (a swap's leave + join) and rebuilding once more if a
change lands while a list is being built; `dispose()` on shutdown. It is
told by `WorldManager`'s `onPlayersChanged` (joins, leaves, a world
deleted under players, `setPlayerGameMode`) and by the connection
builder (every connect, every disconnect) — wired in
`create-game-server.ts`. `queryServerPlayerList` still answers on demand.

**Client**: `GameServerPlayerListWatcher` (mounted in
`game-server-connection-providers.tsx` and `OfflineGameSession`) runs
`useHandleServerPlayerListEvent`: one query, then every broadcast into
`useServerPlayerListStore` (older lists ignored, cleared with the
connection). `useGameServerPlayerList()` reads that store — the lobby's
`GameServerPlayerList` (now saying where each player is), the admin badge
and the chat's name completion share it.

In game (`game/hud/players/`): `player-list.ts` (pure) builds the rows —
you, your world, other worlds (`describeWorld`: the tutorial, "a
dungeon"), unseen players ("Playing"), the lobby — and
`PlayerListPanel` draws them. Holding Tab (`usePlayerListKeyBindings`)
shows `PlayerListOverlay`, a glance that takes neither the pointer nor the
controls (`usePlayerListStore.peeking`; kept mounted once shown so the
headshots do not flash). The touch menu's Players button opens
`PlayersDialog`, a menu dialog (`players` in `menu-dialogs.ts`) whose rows
carry a Whisper button that opens the chat on `/msg <name> ` — and an
Invite button, under the party's own section (see *Parties*). O opens it
too, and so does the game menu's Players button.

## Emotes

**Registry** (`packages/lorahworld-common/src/Emotes/`): `EmoteId.ts`
(`emoteIds`, the menu's order), `EmoteDefinition.ts` (`display_name`,
`description`, `chat_action` — "waves." —, `aliases`, `playback`
`once` | `loop`, `upper_body`), `emotes/<id>.ts` one file each,
`registry.ts` (`EMOTES`, `listEmotes`, `findEmoteByName`),
`emote-cooldown.ts` (`EMOTE_COOLDOWN_SECONDS` = 1), `emote-facing.ts`
(`wrapEmoteFacing`, see below) and `PlayerEmoteState.ts` (the state's
`player_emotes` record). A looping emote is always whole-body (pinned by
the registry test).

**Facing.** Clients cannot otherwise tell which way another player standing
still faces (the world only broadcasts how they move), so an emote carries
the performer's facing: `playEmote.facing_yaw` is the camera's heading as
they emote (any finite yaw; forward = (sin, 0, cos), like a mob's
`facing_yaw`), `apply-play-emote.ts` wraps it to [-π, π] into the
`emotePlayed` entry, and `playerEmoted.facing_yaw` announces it. Every
client — the performer's own included — turns a character standing still
to it while the emote plays (see *Client*).

**Server**: `playEmote` (`PlayEmoteRequest.ts`) is a world input like
`suicide` — `socket-handlers/world-inputs/playEmote.ts` →
`WorldManager.forwardInput` (uid stamped) → the world worker → the action
queue → `process-inputs.ts` → `builder.applyPlayEmote` →
`GameState/simulation/emotes/apply-play-emote.ts`: dropped for the dead,
for players whose game mode is not `visible`, and inside the cooldown;
otherwise `player_emotes[uid]` is set and an `emotePlayed` entry (with the
wrapped facing) logged. `game-tick.ts` drains the emote log after the
inputs and `game-loop/post-tick-broadcast/broadcast-emotes.ts` announces each as `playerEmoted`
to the world room (the performer included).

**Client**:
- Clips: `game/character/CharacterAnimations/clips/emotes/` — one per
  emote (the wave, point, clap and shrug are `upperBody`; the wave and
  point use the free left hand and keep the right hand's carry pose), the
  cheer and the sit built from the rig's shape like the crouch (the dip's
  and the seat's hip drops; `getSitHipDrop` rests the hip ball on the
  ground), and the sit's `emote_sit_down` intro ending exactly on
  `emote_sit`'s first pose. `emote-clip-loaders.ts` is spread into
  `CHARACTER_ANIMATION_CLIP_LOADERS`. `emote-clips.test.ts` checks them on
  the rig mirror on every build: registry agreement, nothing below the
  waist in an upper-body clip, no foot through the ground, the seat on it,
  the clap's hands meeting, the wave's hand above the shoulder.
- `game/emotes/emote-clips.ts` maps each emote to its clip (and intro);
  `emote-icons.ts` its menu/wiki icon — both keyed by every `EmoteId`, so
  a new emote without them does not compile.
- `useHandlePlayerEmotedEvent` (GameLogicProvider) starts the emote, with
  its facing, in `usePlayerEmotesStore` (world-scoped; cleared with the
  world and when a player leaves) and adds the `emote` chat line for
  onlookers within `EMOTE_CHAT_RANGE` (`emote-chat.ts`) — the performer
  always.
- `useCharacterAnimationsController` asks `readActiveEmoteClip`
  (`active-emote.ts`) every frame, for every rig with a uid: it resolves
  the entry with `resolveEmotePlayback` (`emote-playback.ts`, pure — the
  intro, then the clip; a one-shot over after its clip; a whole-body
  emote broken off by moving faster than
  `EMOTE_INTERRUPT_HORIZONTAL_SPEED`, rising or falling, or crouching) and
  stops it in the store once over or once a local combat action started
  after it. The clip then rides the one-shot slot combat actions use
  (`pickAnimationLayers`: upper-body over the legs' movement clip).
- `useCharacterRotationController` reads `readEmoteFacing` (`active-emote.ts`)
  for the same rigs and hands it to `pickCharacterFacing`
  (`game/character/character-facing.ts`, pure): on the move a character
  faces the way they go (a wave on the move, a whole-body emote broken
  off); standing still through an emote they turn to its facing — the
  local player too, so the camera can circle their own dance without the
  character spinning with it, and every screen agrees. Once it is over, the
  local player turns back to the camera and anyone else keeps the facing.
- Sending: `game/emotes/send-emote.ts` `sendLocalEmote` holds back what
  the server would drop (not in a world, dead, unseen, inside the
  cooldown — the last emote sent is module state, forgotten with the
  world's stores by `forgetLastLocalEmote`, as the world forgets the
  server's) with a reason, and sends the camera's yaw
  (`useCameraOrientationStore`) as the facing; the emote plays when the
  server announces it.
  Callers: the emote menu (`game/hud/emotes/EmoteMenuDialog.tsx` — a wheel
  laid out by `emote-wheel-layout.ts`, number keys 1–8; G via
  `useEmoteMenuKeyBindings`, the touch menu's Emotes button; `emotes` in
  `menu-dialogs.ts`) and `commands/emote.ts` (`/emote <name|alias>`, `/e`,
  and `createEmoteShortcutCommands()` registering `/wave`, `/dance`…).

## Adding an emote

1. An id in `Emotes/EmoteId.ts` and a definition in `Emotes/emotes/`,
   added to `registry.ts`.
2. A clip in `clips/emotes/` (a factory of the shape if it moves the hips),
   a loader in `emote-clip-loaders.ts`, its entry in `game/emotes/emote-clips.ts`
   and an icon in `emote-icons.ts` — the compiler points at each.
3. The `/help` lists in `chat-commands.test.ts` gain its command; the
   wiki's Social page (`app/docs/social/`) and the menu pick it up. Run
   `emote-clips.test.ts` and look at it in the character editor's preview
   (the clip's label, "Emote: …").
