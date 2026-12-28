import { toast } from "sonner";
import { responseError } from "@/lib/api/errors";

/** Sends a DELETE request and throws the server's message when it is refused. */
export async function requestDelete(url: string): Promise<void> {
  const res = await fetch(url, { method: "DELETE" });
  if (!res.ok) throw await responseError(res, "Request failed");
}

/**
 * Runs an action on every item, reports how many succeeded and failed, and returns the
 * items that succeeded, so that a partial failure never looks like a full success.
 */
export async function runBulk<T>(
  items: T[],
  action: (item: T) => Promise<unknown>,
  describe: (count: number) => string,
): Promise<T[]> {
  const errors: unknown[] = [];
  const outcomes = await Promise.all(
    items.map((item) =>
      action(item).then(
        () => true,
        (err) => {
          errors.push(err);
          return false;
        },
      ),
    ),
  );

  const succeeded = items.filter((_, i) => outcomes[i]);
  if (succeeded.length > 0) toast.success(describe(succeeded.length));
  if (errors.length > 0) {
    const [first] = errors;
    toast.error(`${errors.length} of ${items.length} failed`, {
      description: first instanceof Error ? first.message : undefined,
    });
  }
  return succeeded;
}
