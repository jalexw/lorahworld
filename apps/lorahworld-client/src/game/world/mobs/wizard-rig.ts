import {
  EVIL_WIZARD_APPEARANCE,
  getMobEquipmentLoadout,
  getMobTypeDefinition,
} from "@lorahworld/common/Combat";
import { getDressedRigHealthBarHeight } from "@/game/equipment/rig-headroom";

/**
 * How far an evil wizard's overhead health bar has to float to clear the
 * tip of its hat. The hat itself is a worn `wizard_hat` (see the mob type's
 * `equipment` and `game/equipment/wearables/wizard-hat-geometry.ts`), so
 * this is the same arithmetic any dressed rig uses: the head joint of the
 * rig the wizard's appearance is drawn on, plus the hat's tip scaled by the
 * head scales, all scaled by its height, plus a little clearance.
 */
export const EVIL_WIZARD_HEALTH_BAR_HEIGHT: number = getDressedRigHealthBarHeight(
  EVIL_WIZARD_APPEARANCE,
  getMobEquipmentLoadout(getMobTypeDefinition("evil_wizard")),
);
