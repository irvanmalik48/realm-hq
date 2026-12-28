import { toast } from "sonner";

/** Copies text and reports the outcome. Resolves to whether it was copied. */
export async function copyText(
  text: string,
  message = "Copied to clipboard",
): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(message);
    return true;
  } catch {
    toast.error("Could not copy to clipboard");
    return false;
  }
}
