import * as React from "react";

/**
 * Tracks one in-flight request per caller. Each `begin()` aborts the previous
 * request and returns a fresh signal, so polling never stacks overlapping
 * fetches, and everything is aborted when the component unmounts.
 */
export function useAbortableRequest() {
  const controllerRef = React.useRef<AbortController | null>(null);

  React.useEffect(() => {
    return () => {
      controllerRef.current?.abort();
      controllerRef.current = null;
    };
  }, []);

  return React.useCallback((): AbortSignal => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    return controller.signal;
  }, []);
}

export function isAbortError(err: unknown): boolean {
  return err instanceof DOMException && err.name === "AbortError";
}
