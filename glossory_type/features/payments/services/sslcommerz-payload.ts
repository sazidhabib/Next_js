export async function parseSslCommerzFormPayload(
  request: Request
): Promise<Record<string, unknown>> {
  const contentType = request.headers.get("content-type") ?? "";
  const record: Record<string, unknown> = {};

  if (
    contentType.includes("application/x-www-form-urlencoded") ||
    contentType.includes("multipart/form-data")
  ) {
    const form = await request.formData();
    for (const [key, value] of form.entries()) {
      if (typeof value === "string") {
        record[key] = value;
      }
    }
    return record;
  }

  try {
    const json = (await request.json()) as unknown;
    if (typeof json === "object" && json !== null) {
      return json as Record<string, unknown>;
    }
  } catch {
    // Fallback empty payload
  }

  return record;
}
