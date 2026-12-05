export const BD_PHONE_REGEX = /^01[3-9]\d{8}$/;

/**
 * Strips spaces, hyphens, parentheses, and optional Bangladesh country prefix (+88 / 88).
 */
export function normalizeBdPhone(input: string): string {
  const stripped = input.trim().replace(/[\s\-()]/g, "");
  if (stripped.startsWith("+8801")) {
    return stripped.slice(3);
  }
  if (stripped.startsWith("8801")) {
    return stripped.slice(2);
  }
  return stripped;
}

/**
 * Validates a normalized Bangladesh mobile number (11 digits starting with 01[3-9]).
 */
export function isValidBdPhone(input: string): boolean {
  return BD_PHONE_REGEX.test(normalizeBdPhone(input));
}

const wholeNumberFormatter = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 0,
});

const decimalNumberFormatter = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Formats an integer paisa amount (BDT * 100) into human-readable BDT currency.
 * Whole BDT values omit decimals (e.g., `৳1,250`), while fractional paisa show 2 decimals (`৳1,250.50`).
 */
export function formatBdt(paisa: number): string {
  if (!Number.isFinite(paisa)) {
    throw new RangeError("Amount in paisa must be a finite number");
  }

  const roundedPaisa = Math.round(paisa);
  const sign = roundedPaisa < 0 ? "-" : "";
  const absPaisa = Math.abs(roundedPaisa);
  const hasFractionalPaisa = absPaisa % 100 !== 0;
  const bdtAmount = absPaisa / 100;

  const formatted = hasFractionalPaisa
    ? decimalNumberFormatter.format(bdtAmount)
    : wholeNumberFormatter.format(bdtAmount);

  return `${sign}৳${formatted}`;
}

export interface SellableVariantInput {
  isActive: boolean;
  stockQty: number;
  reservedQty: number;
  expiryDate: string | Date | null;
}

/**
 * Returns true only when a variant is active, has available unreserved stock,
 * and (if an expiry date is set) expires strictly after today's UTC date.
 */
export function isVariantSellable(
  variant: SellableVariantInput,
  now: Date = new Date()
): boolean {
  if (!variant.isActive) {
    return false;
  }

  if (variant.stockQty - variant.reservedQty <= 0) {
    return false;
  }

  if (variant.expiryDate === null) {
    return true;
  }

  const todayUtc = now.toISOString().slice(0, 10);
  const expiryUtc =
    variant.expiryDate instanceof Date
      ? variant.expiryDate.toISOString().slice(0, 10)
      : variant.expiryDate.slice(0, 10);

  return expiryUtc > todayUtc;
}
