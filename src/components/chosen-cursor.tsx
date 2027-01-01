"use client";

import { useAtomValue } from "jotai";
import { CustomCursor } from "@/components/custom-cursor";
import {
  cursorEnabledAtom,
  cursorHoverScaleAtom,
  cursorPointerSizeAtom,
  cursorSpeedAtom,
  cursorTrailSizeAtom,
} from "@/lib/atoms/cursor";

/** The cursor as set up on the settings page. */
export function ChosenCursor() {
  return (
    <CustomCursor
      enabled={useAtomValue(cursorEnabledAtom)}
      speed={useAtomValue(cursorSpeedAtom)}
      hoverScale={useAtomValue(cursorHoverScaleAtom)}
      trailSize={useAtomValue(cursorTrailSizeAtom)}
      pointerSize={useAtomValue(cursorPointerSizeAtom)}
    />
  );
}
