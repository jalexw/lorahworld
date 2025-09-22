export const previewAnimationIds = ["idle", "walking", "jumping"] as const satisfies readonly string[]

export type PreviewAnimationId = (typeof previewAnimationIds)[number];

export const defaultPreviewAnimation = "idle" as const satisfies PreviewAnimationId;
