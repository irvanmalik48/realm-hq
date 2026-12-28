/** Builds an error from a failed response, using the server's message when it sent one. */
export async function responseError(
  res: Response,
  fallback: string,
): Promise<Error> {
  const data = await res.json().catch(() => null);
  const message = data?.error || data?.message;
  return new Error(
    typeof message === "string" ? message : `${fallback} (${res.status})`,
  );
}
