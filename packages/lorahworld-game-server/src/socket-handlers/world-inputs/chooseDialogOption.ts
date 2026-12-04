// chooseDialogOption.ts
//
// Pick a reply in a conversation with an NPC (see @lorahworld/common/Npcs).

import { z } from "zod";
import { createChooseDialogOptionRequestSchema } from "@lorahworld/common/SocketEvents";
import { createWorldInputHandler } from "../world-input";
import type { TSocketEventHandler } from "../SocketEventHandler";

const chooseDialogOption: TSocketEventHandler<"chooseDialogOption"> = createWorldInputHandler({
  event: "chooseDialogOption",
  schema: createChooseDialogOptionRequestSchema(z),
  forward: (worlds, socket_id, request): void => {
    worlds.forwardInput(socket_id, "chooseDialogOption", request);
  },
});

export default chooseDialogOption;
