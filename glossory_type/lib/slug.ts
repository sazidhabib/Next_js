export const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const ATTRIBUTE_CODE_REGEX = /^[a-z][a-z0-9_]*$/;

/**
 * Converts a display string into a URL-safe lowercase hyphenated slug.
 */
export function slugify(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Converts a display label into a snake_case attribute definition code.
 */
export function toAttributeCode(input: string): string {
  const normalized = input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");

  if (!normalized) {
    return "";
  }
  return /^[a-z]/.test(normalized) ? normalized : `attr_${normalized}`;
}
