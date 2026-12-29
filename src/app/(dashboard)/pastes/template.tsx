import type * as React from "react";
import { DirectionalTransition } from "@/components/directional-transition";

// The dashboard template only remounts when the first path segment changes, so
// navigation inside /pastes needs a template at this level to transition.
export default function PastesTemplate({
  children,
}: {
  children: React.ReactNode;
}) {
  return <DirectionalTransition>{children}</DirectionalTransition>;
}
