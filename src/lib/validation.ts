export function isPlainObject(
  value: unknown,
): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export async function readJsonObject(
  response: Response,
): Promise<Record<string, unknown> | undefined> {
  try {
    const parsed: unknown = await response.json();
    return isPlainObject(parsed) ? parsed : undefined;
  } catch {
    return undefined;
  }
}
