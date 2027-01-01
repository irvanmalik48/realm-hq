import { atomWithStorage } from "jotai/utils";
import { CURSOR_DEFAULTS } from "@/components/custom-cursor";

export const cursorEnabledAtom = atomWithStorage<boolean>(
  "cursorEnabled",
  CURSOR_DEFAULTS.enabled,
);
export const cursorSpeedAtom = atomWithStorage<number>(
  "cursorSpeed",
  CURSOR_DEFAULTS.speed,
);
export const cursorHoverScaleAtom = atomWithStorage<number>(
  "cursorHoverScale",
  CURSOR_DEFAULTS.hoverScale,
);
export const cursorTrailSizeAtom = atomWithStorage<number>(
  "cursorSize",
  CURSOR_DEFAULTS.trailSize,
);
export const cursorPointerSizeAtom = atomWithStorage<number>(
  "cursorPointerSize",
  CURSOR_DEFAULTS.pointerSize,
);
