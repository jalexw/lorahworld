"use client";

import dynamic from "next/dynamic";
import {
  Component,
  useEffect,
  useRef,
  useState,
  type PropsWithChildren,
  type ReactElement,
  type ReactNode,
  type RefObject,
} from "react";
import { Button } from "@schemavaults/ui";
import { Loader2, RotateCcw } from "lucide-react";
import { getMobTypeDefinition, type MobTypeId } from "@lorahworld/common/Combat";
import type { IMobPreviewVariantOption } from "./mob-variant-wiki-stats";
import MobPreviewVariantPicker from "./mob-preview-variant-picker";

const DynamicMobPreviewScene = dynamic(
  () => import("./mob-preview-scene").then((mod) => mod.default),
  {
    ssr: false,
    loading: (): ReactElement => (
      <MobPreviewPlaceholder message="Loading 3D preview…" busy />
    ),
  },
);

/**
 * How far outside the viewport a preview starts rendering. Previews are given
 * a WebGL context only while they are (nearly) on screen: browsers cap how
 * many live contexts a page may hold, and the wiki draws one canvas per mob
 * type in the registry.
 */
const PREVIEW_VISIBILITY_MARGIN = "300px" as const satisfies string;

function MobPreviewPlaceholder({
  message,
  busy = false,
}: {
  message: string;
  busy?: boolean;
}): ReactElement {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-muted-foreground">
      {busy && <Loader2 className="h-6 w-6 animate-spin" aria-hidden />}
      <span className="text-xs font-light">{message}</span>
    </div>
  );
}

/** Whether an element is on screen (or nearly so), for lazily mounting it. */
function useIsNearViewport(ref: RefObject<HTMLElement | null>): boolean {
  const [isNearViewport, setIsNearViewport] = useState<boolean>(false);

  useEffect(() => {
    const element: HTMLElement | null = ref.current;
    if (!element) {
      return;
    }
    if (typeof IntersectionObserver === "undefined") {
      // No observer to ask (old browser, jsdom): just render the preview.
      setIsNearViewport(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries: IntersectionObserverEntry[]): void => {
        const entry: IntersectionObserverEntry | undefined = entries[0];
        if (entry) {
          setIsNearViewport(entry.isIntersecting);
        }
      },
      { rootMargin: PREVIEW_VISIBILITY_MARGIN },
    );
    observer.observe(element);
    return (): void => {
      observer.disconnect();
    };
  }, [ref]);

  return isNearViewport;
}

interface MobPreviewErrorBoundaryState {
  hasError: boolean;
}

/**
 * A mob preview is decoration on a reference page: a machine that cannot give
 * the page a WebGL context should still get the mob's stats, not a blank
 * screen where the article used to be.
 */
class MobPreviewErrorBoundary extends Component<
  PropsWithChildren,
  MobPreviewErrorBoundaryState
> {
  public constructor(props: PropsWithChildren) {
    super(props);
    this.state = { hasError: false };
  }

  public static getDerivedStateFromError(): MobPreviewErrorBoundaryState {
    return { hasError: true };
  }

  public componentDidCatch(error: unknown): void {
    console.error(error);
  }

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <MobPreviewPlaceholder message="This browser could not render the 3D preview." />
      );
    }
    return this.props.children;
  }
}

export interface MobPreviewProps {
  mob_type_id: MobTypeId;
  /** Used to describe the preview to screen readers. */
  display_name: string;
  /**
   * The looks the type comes in (`listMobPreviewVariantOptions`), the first
   * its default: with more than one, the preview offers a switch between
   * them.
   */
  variants?: readonly IMobPreviewVariantOption[];
}

/**
 * The wiki's 3D view of one mob type: the game's own model on a turntable,
 * which the reader can orbit and zoom like the character editor's preview.
 */
export default function MobPreview({
  mob_type_id,
  display_name,
  variants = [],
}: MobPreviewProps): ReactElement {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const isNearViewport: boolean = useIsNearViewport(containerRef);
  const [autoRotate, setAutoRotate] = useState<boolean>(true);
  const [variantId, setVariantId] = useState<string | undefined>(
    variants[0]?.variant_id,
  );
  const variantName: string | undefined = variants.find(
    (variant) => variant.variant_id === variantId,
  )?.display_name;
  // A woolly animal (a sheep) can be shown shorn, as the shears leave it
  const shearable: boolean = getMobTypeDefinition(mob_type_id).fleece !== undefined;
  const [shorn, setShorn] = useState<boolean>(false);

  return (
    <div
      ref={containerRef}
      className="relative h-64 w-full overflow-hidden rounded-md border bg-muted/30 sm:h-72"
    >
      <MobPreviewErrorBoundary>
        {isNearViewport ? (
          <DynamicMobPreviewScene
            mob_type_id={mob_type_id}
            variant_id={variantId}
            shorn={shearable && shorn}
            autoRotate={autoRotate}
          />
        ) : (
          <MobPreviewPlaceholder message="Scroll into view to render" />
        )}
      </MobPreviewErrorBoundary>

      <span className="sr-only">
        3D preview of a {shearable && shorn ? "shorn " : ""}
        {variantName ? `${variantName.toLowerCase()} ` : ""}
        {display_name}.
      </span>

      {variants.length > 1 && (
        <MobPreviewVariantPicker
          variants={variants}
          selected={variantId}
          onSelect={setVariantId}
        />
      )}

      <Button
        type="button"
        size="sm"
        variant={autoRotate ? "default" : "outline"}
        aria-pressed={autoRotate}
        className="absolute right-2 top-2 gap-1.5"
        onClick={(): void => {
          setAutoRotate((rotating: boolean): boolean => !rotating);
        }}
      >
        <RotateCcw className="h-3.5 w-3.5" aria-hidden />
        {autoRotate ? "Stop" : "Rotate"}
      </Button>

      {shearable && (
        <Button
          type="button"
          size="sm"
          variant={shorn ? "default" : "outline"}
          aria-pressed={shorn}
          className="absolute right-2 top-11 h-7 px-2 text-xs"
          onClick={(): void => {
            setShorn((wasShorn: boolean): boolean => !wasShorn);
          }}
        >
          Shorn
        </Button>
      )}

      <p className="pointer-events-none absolute bottom-2 left-2 text-xs text-muted-foreground">
        Drag to orbit, scroll to zoom
      </p>
    </div>
  );
}
