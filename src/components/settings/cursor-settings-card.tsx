"use client";

import { type PrimitiveAtom, useAtom } from "jotai";
import { MousePointer2 } from "lucide-react";
import { toast } from "sonner";
import { useCursorSupported } from "@/components/custom-cursor";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import {
  cursorEnabledAtom,
  cursorHoverScaleAtom,
  cursorPointerSizeAtom,
  cursorSpeedAtom,
  cursorTrailSizeAtom,
} from "@/lib/atoms/cursor";

function SliderRow({
  title,
  description,
  atom,
  format,
  ...range
}: {
  title: string;
  description: string;
  atom: PrimitiveAtom<number>;
  format: (value: number) => string;
  min: number;
  max: number;
  step: number;
}) {
  const [value, setValue] = useAtom(atom);
  return (
    <div className="space-y-2">
      <div className="flex justify-between items-center text-sm">
        <span className="font-medium text-foreground">{title}</span>
        <span className="font-mono text-xs bg-muted px-2 py-0.5 rounded text-primary font-semibold">
          {format(value)}
        </span>
      </div>
      <p className="text-xs text-muted-foreground">{description}</p>
      <Slider
        aria-label={title}
        value={value}
        onValueChange={setValue}
        {...range}
      />
    </div>
  );
}

export function CursorSettingsCard({
  searchQuery = "",
}: {
  searchQuery?: string;
}) {
  const [enabled, setEnabled] = useAtom(cursorEnabledAtom);
  const supported = useCursorSupported();

  const words =
    "custom cursor orb mouse pointer trail follow-up speed hover scale size";
  if (!words.includes(searchQuery.trim().toLowerCase())) return null;

  return (
    <Card className="border-border">
      <CardHeader>
        <div className="flex items-center gap-2">
          <MousePointer2 className="h-5 w-5 text-primary" />
          <CardTitle>Cursor</CardTitle>
        </div>
        <CardDescription>
          Configure the orb that follows the mouse.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-0.5">
            <span className="text-sm font-medium text-foreground">
              Custom Cursor
            </span>
            <p className="text-xs text-muted-foreground">
              {supported
                ? "Display a fluid orb instead of the system cursor."
                : "Needs a mouse, a wide window and animations turned on in your system."}
            </p>
          </div>
          <Switch
            checked={enabled}
            onCheckedChange={(checked) => {
              setEnabled(checked);
              toast(
                checked ? "Custom Cursor Enabled" : "Custom Cursor Disabled",
                {
                  description: checked
                    ? "The orb follows the mouse."
                    : "System cursor restored.",
                },
              );
            }}
            disabled={!supported}
            aria-label="Toggle custom cursor"
          />
        </div>

        {enabled && supported && (
          <div className="space-y-4 pl-4 border-l-2 border-border/60">
            <SliderRow
              title="Follow-up Speed"
              description="Controls how fast the trail follows the pointer. Lower values lag further behind."
              atom={cursorSpeedAtom}
              format={(value) => value.toFixed(2)}
              min={0.05}
              max={0.4}
              step={0.01}
            />
            <SliderRow
              title="Hover Scale"
              description="How much the trail grows over links, buttons and fields."
              atom={cursorHoverScaleAtom}
              format={(value) => `${value.toFixed(2)}x`}
              min={0.75}
              max={2}
              step={0.05}
            />
            <SliderRow
              title="Pointer Size"
              description="The dot at the tip of the pointer."
              atom={cursorPointerSizeAtom}
              format={(value) => `${value}px`}
              min={4}
              max={40}
              step={1}
            />
            <SliderRow
              title="Trail Size"
              description="The larger dot that follows."
              atom={cursorTrailSizeAtom}
              format={(value) => `${value}px`}
              min={8}
              max={80}
              step={1}
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
