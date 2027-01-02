import { ViewTransition } from "react";

export function DirectionalTransition({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ViewTransition
      enter={{
        "nav-forward": "nav-forward",
        "nav-back": "nav-back",
        default: "fade-in",
      }}
      exit={{
        "nav-forward": "nav-forward",
        "nav-back": "nav-back",
        default: "fade-out",
      }}
      default="none"
    >
      {/* Stays in place when a page swaps its skeleton for content. Removing the element that
          is animating would end the transition */}
      <div>{children}</div>
    </ViewTransition>
  );
}
