// /portal — local only: chooses what the portal blocks this player places
// will point at. The server still verifies the destination exists when the
// portal is actually placed.

import type { WorldId } from "@lorahworld/common/WorldDefinition";
import usePortalDestinationStore from "@/stores/usePortalDestinationStore";
import type { IChatCommandDefinition } from "../ChatCommandDefinition";
import { parseWorldIdArgument } from "../arguments";

const PORTAL_USAGE: string = "/portal <world_id|clear>";

const portal: IChatCommandDefinition = {
  usage: PORTAL_USAGE,
  description:
    "Choose the destination world for portal blocks you place (or 'clear' it).",
  run: (args, { addSystemMessage }): void => {
    const [arg] = args;
    const store = usePortalDestinationStore.getState();
    if (!arg) {
      addSystemMessage(
        store.destination
          ? `Portal blocks you place lead to world '${store.destination}'.`
          : `No portal destination set. Usage: ${PORTAL_USAGE}`,
      );
      return;
    }
    if (arg.toLowerCase() === "clear") {
      store.clearDestination();
      addSystemMessage("Cleared the portal destination.");
      return;
    }
    const destination: WorldId | null = parseWorldIdArgument(
      arg,
      addSystemMessage,
    );
    if (destination === null) {
      return;
    }
    store.setDestination(destination);
    addSystemMessage(
      `Portal blocks you place will now lead to world '${destination}'.`,
    );
  },
};

export default portal;
