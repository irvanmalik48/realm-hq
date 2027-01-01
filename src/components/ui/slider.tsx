"use client";

import { Slider as SliderPrimitive } from "@base-ui/react/slider";
import { cn } from "cn";

/**
 * A slider with one thumb. Its name comes from `aria-label`. The padding keeps the thumb
 * inside at both ends; `thumbAlignment="edge"` would too, but it renders synchronously
 * when it mounts, which makes React drop the page transition that brought it in.
 */
function Slider({
  className,
  "aria-label": label,
  ...props
}: SliderPrimitive.Root.Props<number>) {
  return (
    <SliderPrimitive.Root
      data-slot="slider"
      className={cn("w-full", className)}
      {...props}
    >
      <SliderPrimitive.Control className="flex h-5 w-full cursor-pointer px-2 touch-none items-center select-none data-disabled:opacity-50">
        <SliderPrimitive.Track className="h-1.5 w-full rounded-full bg-muted">
          <SliderPrimitive.Indicator className="rounded-full bg-primary" />
          <SliderPrimitive.Thumb
            aria-label={label}
            className="size-4 rounded-full border border-primary bg-background shadow-sm outline-none hover:ring-3 hover:ring-ring/50 has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
          />
        </SliderPrimitive.Track>
      </SliderPrimitive.Control>
    </SliderPrimitive.Root>
  );
}

export { Slider };
