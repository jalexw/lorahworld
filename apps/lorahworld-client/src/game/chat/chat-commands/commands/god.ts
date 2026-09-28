// /god — max out a player (admin): every skill tree to its top level with
// every skill learned, and one of each ability weapon (every staff and the
// iron sword) with its tree's abilities already bound, hotbar first. The
// player hears it like any other progress; the admin gets the tally.

import type { GrantGodModeResponse } from "@lorahworld/common/SocketEvents";
import {
  getItemTypeDefinition,
  isHotbarSlotIndex,
  type ItemTypeId,
} from "@lorahworld/common/Inventory";
import type { IChatCommandDefinition } from "../ChatCommandDefinition";
import {
  CHAT_COMMAND_ACK_TIMEOUT_MS,
  reportAcknowledgement,
} from "../acknowledged-command";
import { parsePlayerTargetArgument } from "../arguments";

/** "a, b and c" */
function joinNames(names: readonly string[]): string {
  if (names.length <= 1) {
    return names[0] ?? "";
  }
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

function itemNames(item_type_ids: readonly ItemTypeId[]): string {
  return joinNames(item_type_ids.map((id) => getItemTypeDefinition(id).display_name));
}

/** The success line: the trees maxed, the weapons handed out, what did not fit. */
export function describeGodModeGranted(
  response: Extract<GrantGodModeResponse, { ok: true }>,
  who: string,
): string {
  const { skill_trees, weapons, not_given } = response;
  const parts: string[] = [
    `God mode for ${who}: all ${skill_trees.length} skill trees maxed, every skill learned.`,
  ];
  if (weapons.length > 0) {
    const inHotbar: number = weapons.filter((weapon) =>
      isHotbarSlotIndex(weapon.inventory_slot),
    ).length;
    const inBackpack: number = weapons.length - inHotbar;
    const where: string =
      inBackpack === 0
        ? "in the hotbar"
        : inHotbar === 0
          ? "in the backpack — the hotbar is full"
          : `${inHotbar} in the hotbar, ${inBackpack} in the backpack`;
    parts.push(
      `Gave ${itemNames(weapons.map((weapon) => weapon.item_type_id))}, abilities bound (${where}).`,
    );
  }
  if (not_given.length > 0) {
    parts.push(`No room for ${itemNames(not_given)}: the inventory is full.`);
  }
  return parts.join(" ");
}

const god: IChatCommandDefinition = {
  usage: "/god [player]",
  description:
    "Max out every skill tree and hand out every staff and a sword, abilities bound (yourself unless a player is named).",
  adminOnly: true,
  run: (args, { connection, addSystemMessage }): void => {
    const target: string | undefined = parsePlayerTargetArgument(args);
    reportAcknowledgement<GrantGodModeResponse>(
      connection.grantGodMode(
        target === undefined ? {} : { target },
        CHAT_COMMAND_ACK_TIMEOUT_MS,
      ),
      addSystemMessage,
      {
        refused: "Could not grant god mode",
        failed: "Granting god mode failed",
        accepted: (response) =>
          describeGodModeGranted(
            response,
            target === undefined ? "you" : response.target.character_name,
          ),
      },
    );
  },
};

export default god;
