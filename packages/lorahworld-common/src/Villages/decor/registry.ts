// The decor passes, in the order they run: an earlier one has first claim on
// a cell. Adding a kind of decor is a pass in a file of its own, listed here.

import type { IVillageDecorPass } from "./VillageDecor";
import { DOOR_PATHS_PASS } from "./door-paths";
import { LAMP_POSTS_PASS } from "./lamp-posts";

export const VILLAGE_DECOR_PASSES: readonly IVillageDecorPass[] = [DOOR_PATHS_PASS, LAMP_POSTS_PASS];
