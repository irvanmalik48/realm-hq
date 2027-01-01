"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";

/** The blog's own values. */
export const CURSOR_DEFAULTS = {
  enabled: true,
  /** How much of the way to the pointer the trail covers in each frame. */
  speed: 0.15,
  /** What the trail grows to over things that can be clicked. */
  hoverScale: 1.5,
  trailSize: 40,
  pointerSize: 16,
};

const HOVER_EASE = 0.15;
const POINTER_HOVER_SCALE = 0.3;
const TRAIL_OPACITY = 0.85;

const INTERACTIVE =
  "a, button, input, select, label, summary, [data-state], [role=button], [role=checkbox], [role=combobox], [role=menuitem], [role=menuitemcheckbox], [role=menuitemradio], [role=option], [role=slider], [role=switch], [role=tab]";

// Touch screens have nothing to follow, and the trail is motion that some people turn off
const SUPPORTED =
  "(any-pointer: fine) and (width >= 48rem) and (prefers-reduced-motion: no-preference)";

function subscribe(onChange: () => void) {
  const query = window.matchMedia(SUPPORTED);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/** Whether this device gets the cursor. False on the server and while hydrating. */
export function useCursorSupported() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(SUPPORTED).matches,
    () => false,
  );
}

/**
 * The blog's cursor: a dot at the pointer, a larger one that trails behind it, and a ring
 * on every click. The styles hide the system's cursor while `custom-cursor-active` is set.
 */
export function CustomCursor({
  enabled = CURSOR_DEFAULTS.enabled,
  speed = CURSOR_DEFAULTS.speed,
  hoverScale = CURSOR_DEFAULTS.hoverScale,
  trailSize = CURSOR_DEFAULTS.trailSize,
  pointerSize = CURSOR_DEFAULTS.pointerSize,
}: Partial<typeof CURSOR_DEFAULTS>) {
  const shown = useCursorSupported() && enabled;
  const pointer = useRef<HTMLDivElement>(null);
  const trail = useRef<HTMLDivElement>(null);
  const pulse = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!shown) return;
    const root = document.documentElement;
    root.classList.add("custom-cursor-active");
    return () => root.classList.remove("custom-cursor-active");
  }, [shown]);

  useEffect(() => {
    if (!shown) return;
    const mouse = { x: 0, y: 0 };
    const at = { x: 0, y: 0, trailScale: 1, pointerScale: 1 };
    let visible = false;
    let hovering = false;
    let frame = 0;

    const draw = () => {
      frame = 0;
      const trailScale = hovering ? hoverScale : 1;
      const pointerScale = hovering ? POINTER_HOVER_SCALE : 1;
      const settled =
        Math.abs(mouse.x - at.x) < 0.05 &&
        Math.abs(mouse.y - at.y) < 0.05 &&
        Math.abs(trailScale - at.trailScale) < 0.005 &&
        Math.abs(pointerScale - at.pointerScale) < 0.005;
      if (settled) {
        Object.assign(at, mouse, { trailScale, pointerScale });
      } else {
        at.x += (mouse.x - at.x) * speed;
        at.y += (mouse.y - at.y) * speed;
        at.trailScale += (trailScale - at.trailScale) * HOVER_EASE;
        at.pointerScale += (pointerScale - at.pointerScale) * HOVER_EASE;
        frame = requestAnimationFrame(draw);
      }
      if (trail.current) {
        trail.current.style.transform = `translate3d(${at.x}px, ${at.y}px, 0) scale(${at.trailScale})`;
        trail.current.style.opacity = visible ? String(TRAIL_OPACITY) : "0";
      }
      if (pointer.current) {
        pointer.current.style.transform = `translate3d(${mouse.x}px, ${mouse.y}px, 0) scale(${at.pointerScale})`;
        pointer.current.style.opacity = visible ? "1" : "0";
      }
    };
    // Nothing runs while the mouse rests
    const redraw = () => {
      if (!frame) frame = requestAnimationFrame(draw);
    };

    const onMove = (event: MouseEvent) => {
      mouse.x = event.clientX;
      mouse.y = event.clientY;
      // Coming into the window, the trail starts at the pointer, not where it was last
      if (!visible) Object.assign(at, mouse);
      visible = true;
      redraw();
    };
    const onLeave = () => {
      visible = false;
      redraw();
    };
    const onOver = (event: MouseEvent) => {
      hovering =
        event.target instanceof Element &&
        event.target.closest(INTERACTIVE) !== null;
      redraw();
    };
    const onClick = (event: MouseEvent) => {
      // Keyboards click too, without a place
      if (event.detail === 0) return;
      const place = `translate3d(${event.clientX}px, ${event.clientY}px, 0)`;
      pulse.current?.animate(
        [
          { transform: `${place} scale(0.5)`, opacity: 0.8 },
          { transform: `${place} scale(2.5)`, opacity: 0 },
        ],
        { duration: 400, easing: "cubic-bezier(0.1, 0.8, 0.3, 1)" },
      );
    };

    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseover", onOver);
    window.addEventListener("click", onClick, true);
    document.addEventListener("mouseleave", onLeave);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseover", onOver);
      window.removeEventListener("click", onClick, true);
      document.removeEventListener("mouseleave", onLeave);
      cancelAnimationFrame(frame);
    };
  }, [shown, speed, hoverScale]);

  if (!shown) return null;

  const centered = (size: number) => ({
    width: size,
    height: size,
    marginLeft: -size / 2,
    marginTop: -size / 2,
  });

  return (
    <div aria-hidden className="custom-cursor print:hidden">
      <div
        ref={pulse}
        style={centered(40)}
        className="pointer-events-none fixed top-0 left-0 z-99997 rounded-full border-2 border-white opacity-0 mix-blend-difference"
      />
      <div
        ref={pointer}
        style={centered(pointerSize)}
        className="custom-cursor-pointer pointer-events-none fixed top-0 left-0 z-99998 rounded-full bg-foreground opacity-0 mix-blend-difference"
      />
      <div
        ref={trail}
        style={centered(trailSize)}
        className="custom-cursor-trail pointer-events-none fixed top-0 left-0 z-99999 rounded-full bg-white opacity-0 mix-blend-difference shadow-[0_0_16px_rgb(255_255_255/0.2)]"
      />
    </div>
  );
}
