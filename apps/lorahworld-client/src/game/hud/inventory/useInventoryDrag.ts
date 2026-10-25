"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  hasPassedDragThreshold,
  isSameInventoryDragEndpoint,
  parseInventoryDragEndpoint,
  type IPoint,
  type TInventoryDragEndpoint,
} from "./inventory-drag";

export interface IInventoryDrag {
  /** Where the dragged item came from. */
  source: TInventoryDragEndpoint;
  /** The slot under the pointer, whether or not it would take the item. */
  target: TInventoryDragEndpoint | null;
}

export interface IUseInventoryDragOptions {
  /** False while the menu is closed: a drag in flight is abandoned. */
  enabled: boolean;
  /** The press has travelled far enough to be a drag rather than a click. */
  onDragStart: (source: TInventoryDragEndpoint) => void;
  /** Let go over a slot (the caller decides what, if anything, that does). */
  onDrop: (source: TInventoryDragEndpoint, target: TInventoryDragEndpoint) => void;
}

export interface IUseInventoryDragResult {
  drag: IInventoryDrag | null;
  /** For a slot holding an item: starts watching the press for a drag. */
  onSlotPointerDown: (source: TInventoryDragEndpoint, event: ReactPointerEvent) => void;
  /** For the ghost following the pointer, which is moved without re-rendering. */
  ghostRef: (element: HTMLElement | null) => void;
}

/**
 * The slot (marked with `data-inventory-slot`, `data-equipment-slot` or
 * `data-chest-slot`) under a point.
 */
function findDragEndpointAt(point: IPoint): TInventoryDragEndpoint | null {
  const element = document
    .elementFromPoint(point.x, point.y)
    ?.closest<HTMLElement>("[data-inventory-slot], [data-equipment-slot], [data-chest-slot]");
  return element ? parseInventoryDragEndpoint(element.dataset) : null;
}

function placeGhost(element: HTMLElement | null, point: IPoint): void {
  if (element) {
    element.style.transform = `translate(${point.x}px, ${point.y}px) translate(-50%, -50%)`;
  }
}

/**
 * Swallow the click the browser fires after a drag's pointerup, so letting
 * go over the slot the drag started on does not also pick that stack up.
 * The click is dispatched with the pointerup, before any timer runs.
 */
function swallowNextClick(): void {
  const swallow = (event: MouseEvent): void => {
    event.stopPropagation();
    event.preventDefault();
  };
  window.addEventListener("click", swallow, { capture: true, once: true });
  window.setTimeout(() => {
    window.removeEventListener("click", swallow, { capture: true });
  }, 0);
}

/**
 * Pointer-driven drag and drop for the inventory menu and the chest dialog.
 * A press on a slot only becomes a drag once it has moved past the
 * threshold, so clicks keep working as click-to-move. While dragging, the
 * pointer position never touches React state — the ghost is moved directly
 * — and the menu only re-renders when the slot under the pointer changes.
 */
export default function useInventoryDrag({
  enabled,
  onDragStart,
  onDrop,
}: IUseInventoryDragOptions): IUseInventoryDragResult {
  const [drag, setDrag] = useState<IInventoryDrag | null>(null);
  const endGestureRef = useRef<(() => void) | null>(null);
  const pointRef = useRef<IPoint>({ x: 0, y: 0 });
  const ghostElementRef = useRef<HTMLElement | null>(null);
  const callbacksRef = useRef({ onDragStart, onDrop });
  useEffect(() => {
    callbacksRef.current = { onDragStart, onDrop };
  }, [onDragStart, onDrop]);

  const cancel = useCallback((): void => {
    endGestureRef.current?.();
    endGestureRef.current = null;
    setDrag(null);
  }, []);
  useEffect(() => {
    if (!enabled) {
      cancel();
    }
  }, [enabled, cancel]);
  useEffect(
    () => (): void => {
      endGestureRef.current?.();
    },
    [],
  );

  const onSlotPointerDown = useCallback(
    (source: TInventoryDragEndpoint, event: ReactPointerEvent): void => {
      if (!enabled || event.button !== 0 || !event.isPrimary) {
        return;
      }
      cancel();
      const pointerId: number = event.pointerId;
      const start: IPoint = { x: event.clientX, y: event.clientY };
      let dragging = false;
      let target: TInventoryDragEndpoint | null = null;

      const onMove = (e: PointerEvent): void => {
        if (e.pointerId !== pointerId) {
          return;
        }
        const point: IPoint = { x: e.clientX, y: e.clientY };
        pointRef.current = point;
        if (!dragging) {
          if (!hasPassedDragThreshold(start, point)) {
            return;
          }
          dragging = true;
          window.getSelection()?.removeAllRanges();
          callbacksRef.current.onDragStart(source);
          target = findDragEndpointAt(point);
          setDrag({ source, target });
          return;
        }
        placeGhost(ghostElementRef.current, point);
        const over = findDragEndpointAt(point);
        if (!isSameInventoryDragEndpoint(over, target)) {
          target = over;
          setDrag({ source, target });
        }
      };
      const onUp = (e: PointerEvent): void => {
        if (e.pointerId !== pointerId) {
          return;
        }
        const wasDragging: boolean = dragging;
        cancel();
        if (!wasDragging) {
          return; // a plain click: the slot's onClick handles it
        }
        swallowNextClick();
        const over = findDragEndpointAt({ x: e.clientX, y: e.clientY });
        if (over) {
          callbacksRef.current.onDrop(source, over);
        }
      };
      const onCancel = (e: PointerEvent): void => {
        if (e.pointerId === pointerId) {
          cancel();
        }
      };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onCancel);
      window.addEventListener("blur", cancel);
      endGestureRef.current = (): void => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", onCancel);
        window.removeEventListener("blur", cancel);
      };
    },
    [enabled, cancel],
  );

  const ghostRef = useCallback((element: HTMLElement | null): void => {
    ghostElementRef.current = element;
    placeGhost(element, pointRef.current);
  }, []);

  return { drag, onSlotPointerDown, ghostRef };
}
