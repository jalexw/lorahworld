import { z } from "zod";

export const cameraSettingsSchema = z
  .object({
    distance: z.number().min(5).max(40),
    yAngle: z.number().min(0).max(90),
  })
  .required({
    distance: true,
    yAngle: true,
  })
  .strict();

export type CameraSettings = z.infer<typeof cameraSettingsSchema>;

export const defaultCameraSettings: CameraSettings = {
  distance: 15,
  yAngle: 25,
};
