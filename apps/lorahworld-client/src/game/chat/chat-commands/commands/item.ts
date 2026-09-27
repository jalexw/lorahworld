// /item — give a player items (admin). The item is named by its id
// (dirt_block, ...); an unknown one lists every id, so the command is its
// own reference.

import type { GiveItemResponse } from "@lorahworld/common/SocketEvents";
import {
  getItemTypeDefinition,
  isItemTypeId,
  itemTypeIds,
  type ItemTypeId,
} from "@lorahworld/common/Inventory";
import type { IChatCommandDefinition } from "../ChatCommandDefinition";
import {
  CHAT_COMMAND_ACK_TIMEOUT_MS,
  reportAcknowledgement,
} from "../acknowledged-command";
import { parseGiveItemArguments, type TGiveItemArguments } from "../arguments";

const ITEM_USAGE: string = "/item <item> [quantity] [player]";

const item: IChatCommandDefinition = {
  usage: ITEM_USAGE,
  description: "Give a player items (one to yourself unless told otherwise).",
  adminOnly: true,
  run: (args, { connection, addSystemMessage }): void => {
    const [rawItem, ...rest] = args;
    if (!rawItem) {
      addSystemMessage(`Usage: ${ITEM_USAGE}`);
      return;
    }
    const id: string = rawItem.toLowerCase();
    if (!isItemTypeId(id)) {
      addSystemMessage(
        `Unknown item '${rawItem}'. Items: ${itemTypeIds.join(", ")}`,
      );
      return;
    }
    const item_type_id: ItemTypeId = id;
    const parsed: TGiveItemArguments = parseGiveItemArguments(rest);
    if (!parsed.ok) {
      addSystemMessage(`${parsed.error} Usage: ${ITEM_USAGE}`);
      return;
    }
    const { quantity, target } = parsed;
    reportAcknowledgement<GiveItemResponse>(
      connection.giveItem(
        {
          item_type_id,
          ...(quantity === undefined ? {} : { quantity }),
          ...(target === undefined ? {} : { target }),
        },
        CHAT_COMMAND_ACK_TIMEOUT_MS,
      ),
      addSystemMessage,
      {
        refused: "Could not give the item",
        failed: "Giving the item failed",
        accepted: (response) => {
          const who: string =
            target === undefined ? "you" : response.target.character_name;
          const whose: string = target === undefined ? "your" : "their";
          const name: string = getItemTypeDefinition(
            response.item_type_id,
          ).display_name;
          return (
            `Gave ${who} ${response.given} × ${name}.` +
            (response.remaining > 0
              ? ` ${response.remaining} did not fit — ${whose} inventory is full.`
              : "")
          );
        },
      },
    );
  },
};

export default item;
