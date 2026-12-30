import { useRef, useState, type ReactNode, type TouchEvent } from "react";

const TRIGGER_PX = 80;

interface Props {
  children: ReactNode;
  className?: string;
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
  leftLabel?: string;
  rightLabel?: string;
}

/** Horizontal swipe actions. Vertical scrolling is left to the browser. */
export default function SwipeRow({ children, className = "", onSwipeLeft, onSwipeRight, leftLabel = "Delete", rightLabel = "Done" }: Props) {
  const start = useRef<{ x: number; y: number } | null>(null);
  const axis = useRef<"x" | "y" | null>(null);
  const distance = useRef(0);
  const swiped = useRef(false);
  const [offset, setOffset] = useState(0);

  const reset = () => {
    start.current = null;
    axis.current = null;
    distance.current = 0;
    setOffset(0);
  };

  const onTouchStart = (event: TouchEvent) => {
    swiped.current = false;
    start.current = { x: event.touches[0].clientX, y: event.touches[0].clientY };
  };

  const onTouchMove = (event: TouchEvent) => {
    if (!start.current) return;
    const dx = event.touches[0].clientX - start.current.x;
    const dy = event.touches[0].clientY - start.current.y;
    if (!axis.current) {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      axis.current = Math.abs(dx) > Math.abs(dy) * 1.5 ? "x" : "y";
    }
    if (axis.current !== "x") return;
    swiped.current = true;
    distance.current = (dx < 0 && !onSwipeLeft) || (dx > 0 && !onSwipeRight) ? 0 : dx;
    setOffset(Math.max(-120, Math.min(120, distance.current)));
  };

  const onTouchEnd = () => {
    const moved = distance.current;
    reset();
    if (moved <= -TRIGGER_PX) onSwipeLeft?.();
    else if (moved >= TRIGGER_PX) onSwipeRight?.();
  };

  return (
    <div
      className={`relative ${className}`}
      style={{ touchAction: "pan-y" }}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      onTouchCancel={reset}
      onClickCapture={(event) => {
        // A swipe must not also count as a tap on the item.
        if (swiped.current) { swiped.current = false; event.stopPropagation(); event.preventDefault(); }
      }}
    >
      {offset !== 0 && (
        <div aria-hidden className={`absolute inset-0 flex items-center px-4 text-sm font-medium ${offset < 0 ? "justify-end text-destructive" : "justify-start text-primary"}`}>
          {offset < 0 ? leftLabel : rightLabel}
        </div>
      )}
      <div style={{ transform: offset ? `translateX(${offset}px)` : undefined }}>{children}</div>
    </div>
  );
}
